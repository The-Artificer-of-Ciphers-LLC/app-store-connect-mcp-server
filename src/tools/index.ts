import type { McpServer } from '@modelcontextprotocol/server';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import type { AppStoreConnectConfig } from '../types/index.js';

export type DomainToolRegistrar = (server: McpServer, client: AppStoreConnectClient) => void;

export function registerAppTools(_server: McpServer, _client: AppStoreConnectClient): void {
  // Implemented by Wave 2B (src/tools/apps.ts)
}

export function registerBetaTools(_server: McpServer, _client: AppStoreConnectClient): void {
  // Implemented by Wave 2B (src/tools/beta.ts)
}

export function registerBundleTools(_server: McpServer, _client: AppStoreConnectClient): void {
  // Implemented by Wave 2B (src/tools/bundles.ts)
}

export function registerDeviceTools(_server: McpServer, _client: AppStoreConnectClient): void {
  // Implemented by Wave 2B (src/tools/devices.ts)
}

export function registerUserTools(_server: McpServer, _client: AppStoreConnectClient): void {
  // Implemented by Wave 2B (src/tools/users.ts)
}

export function registerAnalyticsTools(
  _server: McpServer,
  _client: AppStoreConnectClient,
  _config: AppStoreConnectConfig
): void {
  // Implemented by Wave 2B (src/tools/analytics.ts)
}

export function registerLocalizationTools(_server: McpServer, _client: AppStoreConnectClient): void {
  // Implemented by Wave 2B (src/tools/localizations.ts)
}

export function registerXcodeTools(_server: McpServer): void {
  // Implemented by Wave 2B (src/tools/xcode.ts)
}

export function registerAllTools(
  server: McpServer,
  client: AppStoreConnectClient,
  config: AppStoreConnectConfig
): void {
  registerAppTools(server, client);
  registerBetaTools(server, client);
  registerBundleTools(server, client);
  registerDeviceTools(server, client);
  registerUserTools(server, client);
  registerAnalyticsTools(server, client, config);
  registerLocalizationTools(server, client);

  if (config.enableXcodeTools !== false) {
    registerXcodeTools(server);
  }
}
