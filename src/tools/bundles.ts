import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { BundleHandlers } from '../handlers/bundles.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import { BUNDLE_PLATFORMS, CAPABILITY_TYPES } from '../types/bundles.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerBundleTools(server: McpServer, client: AppStoreConnectClient): void {
  const handlers = new BundleHandlers(client);

  server.registerTool(
    'create_bundle_id',
    {
      description: 'Register a new bundle identifier for an iOS or macOS app',
      inputSchema: z.object({
        identifier: z.string().describe('The bundle identifier string (e.g., com.example.app)'),
        name: z.string().describe('A descriptive name for the bundle ID'),
        platform: z.enum(BUNDLE_PLATFORMS).describe('The platform for this bundle ID'),
        seedId: z.string().optional().describe('Optional Team ID prefix (defaults to your primary Team ID)')
      }),
      annotations: {
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.createBundleId(args))
  );

  server.registerTool(
    'list_bundle_ids',
    {
      description: 'Find and list bundle identifiers registered in your account',
      inputSchema: z.object({
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of bundle IDs to return (default: 100, max: 200)'),
        sort: z
          .enum(['id', '-id', 'name', '-name', 'platform', '-platform', 'seedId', '-seedId'])
          .optional()
          .describe('Sort order for the results'),
        filter: z
          .object({
            identifier: z.string().optional().describe('Filter by bundle identifier string'),
            name: z.string().optional().describe('Filter by name'),
            platform: z.enum(BUNDLE_PLATFORMS).optional().describe('Filter by platform'),
            seedId: z.string().optional().describe('Filter by Team ID prefix')
          })
          .optional()
          .describe('Filter criteria for bundle IDs'),
        include: z
          .array(z.enum(['profiles', 'bundleIdCapabilities', 'app']))
          .optional()
          .describe('Related resources to include')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listBundleIds(args))
  );

  server.registerTool(
    'get_bundle_id_info',
    {
      description: 'Get detailed information about a specific bundle ID',
      inputSchema: z.object({
        bundleIdId: z.string().describe('The ID of the bundle ID resource'),
        include: z
          .array(z.enum(['profiles', 'bundleIdCapabilities', 'app']))
          .optional()
          .describe('Related resources to include'),
        fields: z
          .object({
            bundleIds: z
              .array(z.enum(['identifier', 'name', 'platform', 'seedId']))
              .optional()
              .describe('Fields to include for bundleIds')
          })
          .optional()
          .describe('Specific fields to include in the response')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.getBundleIdInfo(args))
  );

  server.registerTool(
    'enable_bundle_capability',
    {
      description: 'Enable a capability for a specific bundle ID',
      inputSchema: z.object({
        bundleIdId: z.string().describe('The ID of the bundle ID resource'),
        capabilityType: z.enum(CAPABILITY_TYPES).describe('The type of capability to enable'),
        settings: z
          .array(
            z.object({
              key: z.string().describe('Setting key'),
              options: z.array(
                z.object({
                  key: z.string().describe('Option key'),
                  enabled: z.boolean().describe('Whether the option is enabled')
                })
              )
            })
          )
          .optional()
          .describe('Optional settings for the capability')
      }),
      annotations: {
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.enableBundleCapability(args))
  );

  server.registerTool(
    'disable_bundle_capability',
    {
      description: 'Disable a capability for a bundle ID',
      inputSchema: z.object({
        capabilityId: z.string().describe('The ID of the bundleIdCapability resource to disable')
      }),
      annotations: {
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.disableBundleCapability(args))
  );
}
