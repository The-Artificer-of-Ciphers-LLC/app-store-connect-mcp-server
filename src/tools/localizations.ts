import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { LocalizationHandlers } from '../handlers/localizations.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import {
  APP_STORE_PLATFORMS,
  APP_STORE_VERSION_LOCALIZATION_FIELDS,
  APP_VERSION_RELEASE_TYPES,
  APP_VERSION_STATES
} from '../types/localizations.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

export function registerLocalizationTools(server: McpServer, client: AppStoreConnectClient): void {
  const handlers = new LocalizationHandlers(client);

  server.registerTool(
    'create_app_store_version',
    {
      description: 'Create a new App Store version for an app',
      inputSchema: z.object({
        appId: z.string().describe('The ID of the app'),
        platform: z.enum(APP_STORE_PLATFORMS).describe('The platform for the new version'),
        versionString: z.string().describe('The version number in format X.Y or X.Y.Z (e.g., 1.0 or 1.0.0)'),
        copyright: z.string().optional().describe('The copyright notice for the version (e.g., "2025 Example Inc.")'),
        releaseType: z
          .enum(APP_VERSION_RELEASE_TYPES)
          .optional()
          .describe('How the version should be released after approval'),
        earliestReleaseDate: z
          .string()
          .optional()
          .describe('ISO 8601 date string for scheduled release (required if releaseType is SCHEDULED)'),
        buildId: z.string().optional().describe('The ID of a build to associate with this version')
      }),
      annotations: {
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.createAppStoreVersion(args))
  );

  server.registerTool(
    'list_app_store_versions',
    {
      description: 'Get all App Store versions for an app',
      inputSchema: z.object({
        appId: z.string().describe('The ID of the app'),
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of versions to return (default: 100)'),
        filter: z
          .object({
            platform: z.enum(APP_STORE_PLATFORMS).optional().describe('Filter by platform'),
            versionString: z.string().optional().describe('Filter by version string'),
            appVersionState: z
              .enum(APP_VERSION_STATES)
              .optional()
              .describe('Filter by App Store version state (ASC API 3.3+)'),
            appStoreState: z
              .string()
              .optional()
              .describe('Deprecated in ASC API 3.3+; prefer appVersionState')
          })
          .optional()
          .describe('Filter criteria for versions')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listAppStoreVersions(args))
  );

  server.registerTool(
    'list_app_store_version_localizations',
    {
      description: 'Get all localizations for a specific App Store version',
      inputSchema: z.object({
        appStoreVersionId: z.string().describe('The ID of the App Store version'),
        limit: z.number().int().min(1).max(200).optional().describe('Maximum number of localizations to return (default: 100)')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.listAppStoreVersionLocalizations(args))
  );

  server.registerTool(
    'get_app_store_version_localization',
    {
      description: 'Get a specific App Store version localization',
      inputSchema: z.object({
        localizationId: z.string().describe('The ID of the App Store version localization')
      }),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.getAppStoreVersionLocalization(args))
  );

  server.registerTool(
    'update_app_store_version_localization',
    {
      description: 'Update a specific field in an App Store version localization',
      inputSchema: z.object({
        localizationId: z.string().describe('The ID of the App Store version localization'),
        field: z
          .enum(APP_STORE_VERSION_LOCALIZATION_FIELDS)
          .describe('The localization field to update'),
        value: z.string().describe('The new value for the field')
      }),
      annotations: {
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    wrapToolHandler((args) => handlers.updateAppStoreVersionLocalization(args))
  );
}
