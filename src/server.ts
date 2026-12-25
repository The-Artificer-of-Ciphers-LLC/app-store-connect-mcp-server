import { McpServer } from '@modelcontextprotocol/server';
import { AppStoreConnectClient } from './services/appstore-client.js';
import { registerAllTools } from './tools/index.js';
import type { AppStoreConnectConfig } from './types/index.js';

export const SERVER_INFO = {
  name: 'appstore-connect-mcp-server',
  version: '1.1.2'
} as const;

export function createServer(config: AppStoreConnectConfig, _ctx?: unknown): McpServer {
  const client = new AppStoreConnectClient(config);

  const server = new McpServer(SERVER_INFO, {
    capabilities: {
      tools: {}
    },
    cacheHints: {
      'tools/list': { ttlMs: 300_000, cacheScope: 'public' },
      'server/discover': { ttlMs: 300_000, cacheScope: 'public' }
    }
  });

  registerAllTools(server, client, config);

  return server;
}
