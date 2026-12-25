import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { AnalyticsHandlers } from '../handlers/analytics.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import type { AppStoreConnectConfig } from '../types/common.js';
import {
  ANALYTICS_ACCESS_TYPES,
  ANALYTICS_REPORT_CATEGORIES,
  FINANCE_REPORT_TYPES,
  SALES_REPORT_FREQUENCIES,
  SALES_REPORT_SUB_TYPES,
  SALES_REPORT_TYPES
} from '../types/analytics.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerAnalyticsTools(
  server: McpServer,
  client: AppStoreConnectClient,
  config: AppStoreConnectConfig
): void {
  const handlers = new AnalyticsHandlers(client, config);

  server.registerTool(
    'create_analytics_report_request',
    {
      description: 'Create a new analytics report request for an app',
      inputSchema: z.object({
        appId: z.string().describe('The ID of the app'),
        accessType: z
          .enum(ANALYTICS_ACCESS_TYPES)
          .optional()
          .describe('Access type for the report (default: ONE_TIME_SNAPSHOT)')
      }),
      annotations: {
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.createAnalyticsReportRequest(args))
  );

  server.registerTool(
    'list_analytics_reports',
    {
      description: 'Get a list of available analytics reports for a specific report request',
      inputSchema: z.object({
        reportRequestId: z.string().describe('The ID of the analytics report request'),
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of reports to return (default: 100)'),
        filter: z
          .object({
            category: z.enum(ANALYTICS_REPORT_CATEGORIES).optional().describe('Filter by report category')
          })
          .optional()
          .describe('Filter criteria for reports')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listAnalyticsReports(args))
  );

  server.registerTool(
    'list_analytics_report_segments',
    {
      description: 'Get a list of downloadable segments for a specific analytics report',
      inputSchema: z.object({
        reportId: z.string().describe('The ID of the analytics report'),
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of segments to return (default: 100)')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listAnalyticsReportSegments(args))
  );

  server.registerTool(
    'download_analytics_report_segment',
    {
      description: 'Download data from a specific analytics report segment URL',
      inputSchema: z.object({
        segmentUrl: z.string().url().describe('The URL of the analytics report segment to download')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.downloadAnalyticsReportSegment(args))
  );

  if (config.vendorNumber) {
    server.registerTool(
      'download_sales_report',
      {
        description: 'Download sales and trends reports (decompressed TSV) from App Store Connect',
        inputSchema: z.object({
          vendorNumber: z
            .string()
            .optional()
            .describe('Your App Store Connect vendor number (optional if APP_STORE_CONNECT_VENDOR_NUMBER is set)'),
          reportType: z.enum(SALES_REPORT_TYPES).optional().describe('Type of report to download (default: SALES)'),
          reportSubType: z.enum(SALES_REPORT_SUB_TYPES).optional().describe('Sub-type of report (default: SUMMARY)'),
          frequency: z.enum(SALES_REPORT_FREQUENCIES).optional().describe('Report frequency (default: MONTHLY)'),
          reportDate: z.string().describe('Report date (YYYY-MM-DD for DAILY/WEEKLY, YYYY-MM for MONTHLY, YYYY for YEARLY)'),
          version: z.string().optional().describe('Optional report version (e.g., 1_0, 1_1, 1_3)')
        }),
        annotations: {
          readOnlyHint: true,
          openWorldHint: true
        }
      },
      wrapToolHandler((args) => handlers.downloadSalesReport(args))
    );

    server.registerTool(
      'download_finance_report',
      {
        description: 'Download finance reports (decompressed TSV) from App Store Connect',
        inputSchema: z.object({
          vendorNumber: z
            .string()
            .optional()
            .describe('Your App Store Connect vendor number (optional if APP_STORE_CONNECT_VENDOR_NUMBER is set)'),
          reportDate: z.string().describe('Report date in YYYY-MM format (e.g., 2024-01)'),
          regionCode: z.string().describe('Region code (e.g., US, EU, JP, ZZ for all regions)'),
          reportType: z.enum(FINANCE_REPORT_TYPES).describe('Finance report type (FINANCIAL or FINANCE_DETAIL)')
        }),
        annotations: {
          readOnlyHint: true,
          openWorldHint: true
        }
      },
      wrapToolHandler((args) => handlers.downloadFinanceReport(args))
    );
  }
}
