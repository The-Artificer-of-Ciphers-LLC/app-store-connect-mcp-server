#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createServer } from './server.js';
import { validateConfig } from './services/auth.js';
import type { AppStoreConnectConfig } from './types/index.js';

function configFromProcessEnv(): AppStoreConnectConfig {
  return {
    keyId: process.env.APP_STORE_CONNECT_KEY_ID ?? '',
    issuerId: process.env.APP_STORE_CONNECT_ISSUER_ID ?? '',
    privateKey: process.env.APP_STORE_CONNECT_PRIVATE_KEY,
    privateKeyPath: process.env.APP_STORE_CONNECT_P8_PATH,
    vendorNumber: process.env.APP_STORE_CONNECT_VENDOR_NUMBER,
    enableXcodeTools: true
  };
}

function main(): void {
  const config = configFromProcessEnv();
  validateConfig(config);

  serveStdio(() => createServer(config), {
    onerror: (error) => {
      console.error('MCP stdio server error:', error);
    }
  });
}

try {
  main();
} catch (error) {
  console.error('Failed to start App Store Connect MCP server:', error);
  process.exit(1);
}
