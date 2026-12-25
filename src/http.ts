import http from 'node:http';
import { createMcpHandler } from '@modelcontextprotocol/server';
import {
  localhostHostValidation,
  localhostOriginValidation,
  toNodeHandler
} from '@modelcontextprotocol/node';
import { createServer, SERVER_INFO } from './server.js';
import { validateConfig } from './services/auth.js';
import type { AppStoreConnectConfig } from './types/index.js';

function configFromProcessEnv(): AppStoreConnectConfig {
  return {
    keyId: process.env.APP_STORE_CONNECT_KEY_ID ?? '',
    issuerId: process.env.APP_STORE_CONNECT_ISSUER_ID ?? '',
    privateKey: process.env.APP_STORE_CONNECT_PRIVATE_KEY,
    privateKeyPath: process.env.APP_STORE_CONNECT_P8_PATH,
    vendorNumber: process.env.APP_STORE_CONNECT_VENDOR_NUMBER,
    enableXcodeTools: process.env.ENABLE_XCODE_TOOLS === 'true'
  };
}

const config = configFromProcessEnv();
validateConfig(config);

const mcpHandler = createMcpHandler(
  (ctx) => createServer(config, ctx),
  { legacy: 'stateless' }
);
const nodeMcpHandler = toNodeHandler(mcpHandler, {
  onerror: (error) => {
    console.error('MCP HTTP handler error:', error);
  }
});

const validateHost = localhostHostValidation();
const validateOrigin = localhostOriginValidation();

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      service: SERVER_INFO.name,
      version: SERVER_INFO.version
    }));
    return;
  }

  if (url.pathname === '/mcp') {
    if (!validateHost(req, res) || !validateOrigin(req, res)) {
      return;
    }
    void nodeMcpHandler(req, res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(port, host, () => {
  console.error(`App Store Connect MCP HTTP server listening on http://${host}:${port}/mcp`);
});
