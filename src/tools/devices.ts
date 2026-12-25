import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { DeviceHandlers } from '../handlers/devices.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import {
  DEVICE_CLASSES,
  DEVICE_FIELD_OPTIONS,
  DEVICE_PLATFORMS,
  DEVICE_SORT_OPTIONS,
  DEVICE_STATUSES
} from '../types/devices.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerDeviceTools(server: McpServer, client: AppStoreConnectClient): void {
  const handlers = new DeviceHandlers(client);

  server.registerTool(
    'list_devices',
    {
      description: 'Get a list of all devices registered in your App Store Connect account',
      inputSchema: z.object({
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of devices to return (default: 100, max: 200)'),
        sort: z.enum(DEVICE_SORT_OPTIONS).optional().describe('Sort order for the results'),
        filter: z
          .object({
            name: z.string().optional().describe('Filter by device name'),
            platform: z.enum(DEVICE_PLATFORMS).optional().describe('Filter by platform'),
            status: z.enum(DEVICE_STATUSES).optional().describe('Filter by device status'),
            udid: z.string().optional().describe('Filter by device UDID'),
            deviceClass: z.enum(DEVICE_CLASSES).optional().describe('Filter by device class (includes APPLE_VISION_PRO)')
          })
          .optional()
          .describe('Filter criteria for devices'),
        fields: z
          .object({
            devices: z.array(z.enum(DEVICE_FIELD_OPTIONS)).optional().describe('Fields to include for devices')
          })
          .optional()
          .describe('Specific fields to include in the response')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listDevices(args))
  );
}
