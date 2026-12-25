import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { UserHandlers } from '../handlers/users.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import { USER_INCLUDE_OPTIONS, USER_ROLES, USER_SORT_OPTIONS } from '../types/users.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerUserTools(server: McpServer, client: AppStoreConnectClient): void {
  const handlers = new UserHandlers(client);

  server.registerTool(
    'list_users',
    {
      description: 'Get a list of all users registered on your App Store Connect team',
      inputSchema: z.object({
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of users to return (default: 100, max: 200)'),
        sort: z.enum(USER_SORT_OPTIONS).optional().describe('Sort order for the results'),
        filter: z
          .object({
            username: z.string().optional().describe('Filter by username'),
            roles: z
              .array(z.enum(USER_ROLES))
              .optional()
              .describe('Filter by user roles (note: ACCESS_TO_REPORTS is deprecated in ASC API 4.3)'),
            visibleApps: z.array(z.string()).optional().describe('Filter by visible app IDs')
          })
          .optional()
          .describe('Filter criteria for users'),
        include: z.array(z.enum(USER_INCLUDE_OPTIONS)).optional().describe('Related resources to include')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listUsers(args))
  );
}
