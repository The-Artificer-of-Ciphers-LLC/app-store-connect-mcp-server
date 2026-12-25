import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { BetaHandlers } from '../handlers/beta.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerBetaTools(server: McpServer, client: AppStoreConnectClient): void {
  const handlers = new BetaHandlers(client);

  server.registerTool(
    'list_beta_groups',
    {
      description: 'Get a list of all beta groups (internal and external), with optional filters',
      inputSchema: z.object({
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of beta groups to return (default: 100)'),
        appId: z.string().optional().describe('Filter beta groups by app ID (filter[app])'),
        isInternalGroup: z.boolean().optional().describe('Filter by whether the group is an internal group'),
        name: z.string().optional().describe('Filter beta groups by name'),
        publicLinkEnabled: z.boolean().optional().describe('Filter by whether public link is enabled')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listBetaGroups(args))
  );

  server.registerTool(
    'list_group_testers',
    {
      description: 'Get a list of all beta testers in a specific beta group',
      inputSchema: z.object({
        groupId: z.string().describe('The ID of the beta group'),
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of testers to return (default: 100)')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listGroupTesters(args))
  );

  server.registerTool(
    'add_tester_to_group',
    {
      description: 'Add a new beta tester to a specific beta group',
      inputSchema: z.object({
        groupId: z.string().describe('The ID of the beta group'),
        email: z.string().email().describe('Email address of the tester'),
        firstName: z.string().describe('First name of the tester'),
        lastName: z.string().describe('Last name of the tester')
      }),
      annotations: {
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.addTesterToGroup(args))
  );

  server.registerTool(
    'remove_tester_from_group',
    {
      description: 'Remove a beta tester from a specific beta group',
      inputSchema: z.object({
        groupId: z.string().describe('The ID of the beta group'),
        testerId: z.string().describe('The ID of the beta tester')
      }),
      annotations: {
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.removeTesterFromGroup(args))
  );

  server.registerTool(
    'list_beta_feedback_screenshots',
    {
      description: 'List beta feedback screenshot submissions for an app with optional filters',
      inputSchema: z.object({
        appId: z.string().optional().describe('The App Store Connect app ID (required if bundleId is not provided)'),
        bundleId: z.string().optional().describe('The bundle ID of the app (e.g., com.example.app). Can be used instead of appId'),
        buildId: z.string().optional().describe('Filter feedback by specific build ID'),
        devicePlatform: z.enum(['IOS', 'MAC_OS', 'TV_OS', 'VISION_OS']).optional().describe('Filter by device platform'),
        appPlatform: z.enum(['IOS', 'MAC_OS', 'TV_OS', 'VISION_OS']).optional().describe('Filter by app platform'),
        deviceModel: z.string().optional().describe('Filter by device model (e.g., iPhone15,2)'),
        osVersion: z.string().optional().describe('Filter by OS version (e.g., 17.4)'),
        testerId: z.string().optional().describe('Filter by specific beta tester ID'),
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of feedback items to return (default: 50, max: 200)'),
        sort: z.enum(['createdDate', '-createdDate']).optional().describe('Sort order by creation date (default: -createdDate for newest first)'),
        includeBuilds: z.boolean().optional().describe('Include related build information'),
        includeTesters: z.boolean().optional().describe('Include related tester information')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listBetaFeedbackScreenshots(args))
  );

  server.registerTool(
    'get_beta_feedback_screenshot',
    {
      description: 'Get detailed information about a specific beta feedback screenshot submission and optionally download the screenshot image',
      inputSchema: z.object({
        feedbackId: z.string().describe('The ID of the beta feedback screenshot submission'),
        includeBuilds: z.boolean().optional().describe('Include related build information'),
        includeTesters: z.boolean().optional().describe('Include related tester information'),
        downloadScreenshot: z.boolean().optional().describe('Download and return the screenshot image as base64 (default: true)')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.getBetaFeedbackScreenshot(args))
  );
}
