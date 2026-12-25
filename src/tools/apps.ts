import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { AppHandlers } from '../handlers/apps.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import { APP_INCLUDE_OPTIONS } from '../types/apps.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerAppTools(server: McpServer, client: AppStoreConnectClient): void {
  const handlers = new AppHandlers(client);

  server.registerTool(
    'list_apps',
    {
      description: 'Get a list of all apps in App Store Connect, optionally filtered by bundle ID',
      inputSchema: z.object({
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of apps to return (default: 100, max: 200)'),
        bundleId: z.string().optional().describe('Filter apps by bundle ID (e.g., com.example.app)')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listApps(args))
  );

  server.registerTool(
    'get_app_info',
    {
      description: 'Get detailed information about a specific app',
      inputSchema: z.object({
        appId: z.string().describe('The ID of the app'),
        include: z
          .array(z.enum(APP_INCLUDE_OPTIONS))
          .optional()
          .describe('Related resources to include in the response')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.getAppInfo(args))
  );
}
