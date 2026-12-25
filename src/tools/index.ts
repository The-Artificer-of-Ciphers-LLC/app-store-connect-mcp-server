import type { McpServer } from '@modelcontextprotocol/server';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import type { AppStoreConnectConfig } from '../types/index.js';

import { registerAppTools } from './apps.js';
import { registerBetaTools } from './beta.js';
import { registerBundleTools } from './bundles.js';
import { registerDeviceTools } from './devices.js';
import { registerUserTools } from './users.js';
import { registerAnalyticsTools } from './analytics.js';
import { registerLocalizationTools } from './localizations.js';
import { registerXcodeTools } from './xcode.js';
import { registerV4Tools } from './v4-features.js';

export {
  registerAppTools,
  registerBetaTools,
  registerBundleTools,
  registerDeviceTools,
  registerUserTools,
  registerAnalyticsTools,
  registerLocalizationTools,
  registerXcodeTools,
  registerV4Tools
};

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
  registerV4Tools(server, client);

  if (config.enableXcodeTools !== false) {
    registerXcodeTools(server);
  }
}
