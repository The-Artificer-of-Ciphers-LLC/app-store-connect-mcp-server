import { createMcpHandler } from '@modelcontextprotocol/server';
import type { ExecutionContext } from '@cloudflare/workers-types';
import { createServer, SERVER_INFO } from './server.js';
import { validateConfig } from './services/auth.js';
import type { AppStoreConnectConfig } from './types/index.js';

export interface Env {
  APP_STORE_CONNECT_KEY_ID: string;
  APP_STORE_CONNECT_ISSUER_ID: string;
  APP_STORE_CONNECT_PRIVATE_KEY: string;
  APP_STORE_CONNECT_VENDOR_NUMBER?: string;
}

function configFromEnv(env: Env): AppStoreConnectConfig {
  return {
    keyId: env.APP_STORE_CONNECT_KEY_ID ?? '',
    issuerId: env.APP_STORE_CONNECT_ISSUER_ID ?? '',
    privateKey: env.APP_STORE_CONNECT_PRIVATE_KEY,
    vendorNumber: env.APP_STORE_CONNECT_VENDOR_NUMBER,
    enableXcodeTools: false
  };
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/health') {
      return Response.json({
        status: 'ok',
        service: SERVER_INFO.name,
        version: SERVER_INFO.version
      });
    }

    if (url.pathname === '/mcp') {
      const config = configFromEnv(env);
      try {
        validateConfig(config);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Invalid server configuration';
        return Response.json({ error: message }, { status: 500 });
      }

      const handler = createMcpHandler(
        (mcpCtx) => createServer(config, mcpCtx),
        { legacy: 'stateless' }
      );
      return handler.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  }
};
