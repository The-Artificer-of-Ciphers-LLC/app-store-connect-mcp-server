import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import {
  CLIENT_CAPABILITIES_META_KEY,
  createMcpHandler,
  PROTOCOL_VERSION_META_KEY,
  SERVER_INFO_META_KEY
} from '@modelcontextprotocol/server';
import type { ExecutionContext } from '@cloudflare/workers-types';
import { AuthService } from '../src/services/auth.js';
import { createServer } from '../src/server.js';
import worker, { type Env } from '../src/worker.js';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64UrlDecodeToBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64url.length / 4) * 4, '=');
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function base64UrlDecodeJson<T = Record<string, unknown>>(b64url: string): T {
  const bytes = base64UrlDecodeToBytes(b64url);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

async function generateTestKeyPairPem(): Promise<{ privateKeyPem: string; publicKey: CryptoKey }> {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  const b64 = arrayBufferToBase64(pkcs8);
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64;
  const privateKeyPem = `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`;

  return { privateKeyPem, publicKey: keyPair.publicKey };
}

function makeMcpV2Request(
  method: string,
  params: Record<string, unknown> = {},
  id: number = 1
): Request {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/event-stream',
    'MCP-Protocol-Version': '2026-07-28',
    'Mcp-Method': method
  };
  if (method === 'tools/call' && typeof params.name === 'string') {
    headers['Mcp-Name'] = params.name;
  }

  return new Request('https://example.workers.dev/mcp', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id,
      method,
      params: {
        ...params,
        _meta: {
          [PROTOCOL_VERSION_META_KEY]: '2026-07-28',
          [CLIENT_CAPABILITIES_META_KEY]: {}
        }
      }
    })
  });
}

describe('MCP 2026-07-28 Stateless Runtime & WebCrypto Auth', () => {
  let privateKeyPem: string;
  let publicKey: CryptoKey;
  let testEnv: Env;
  const dummyCtx = {} as ExecutionContext;
  const originalFetch = globalThis.fetch;

  beforeAll(async () => {
    const generated = await generateTestKeyPairPem();
    privateKeyPem = generated.privateKeyPem;
    publicKey = generated.publicKey;
    testEnv = {
      APP_STORE_CONNECT_KEY_ID: 'TEST_KEY_ID',
      APP_STORE_CONNECT_ISSUER_ID: 'TEST_ISSUER_ID',
      APP_STORE_CONNECT_PRIVATE_KEY: privateKeyPem,
      APP_STORE_CONNECT_VENDOR_NUMBER: '12345678'
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('generates valid ES256 JWT with expected header, claims, and verifiable signature', async () => {
    // Also test literal \n normalization (common in CF Worker secrets / env vars)
    const escapedPem = privateKeyPem.replace(/\n/g, '\\n');
    const auth = new AuthService({
      keyId: 'KEY1234567',
      issuerId: 'ISSUER-UUID-9999',
      privateKey: escapedPem
    });

    const token = await auth.generateToken();
    const parts = token.split('.');
    expect(parts).toHaveLength(3);

    const [headerB64, payloadB64, sigB64] = parts;
    const header = base64UrlDecodeJson(headerB64);
    const payload = base64UrlDecodeJson<{ iss: string; iat: number; exp: number; aud: string }>(payloadB64);

    expect(header).toEqual({
      alg: 'ES256',
      kid: 'KEY1234567',
      typ: 'JWT'
    });

    expect(payload.iss).toBe('ISSUER-UUID-9999');
    expect(payload.aud).toBe('appstoreconnect-v1');
    expect(typeof payload.iat).toBe('number');
    expect(payload.exp - payload.iat).toBe(1200);

    const sigBytes = base64UrlDecodeToBytes(sigB64);
    const signingInputBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const isValid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      sigBytes,
      signingInputBytes
    );
    expect(isValid).toBe(true);
  });

  it('serves GET /health on Cloudflare Worker entrypoint', async () => {
    const res = await worker.fetch(new Request('https://example.workers.dev/health'), testEnv, dummyCtx);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; service: string; version: string };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('appstore-connect-mcp-server');
  });

  it('serves stateless server/discover, tools/list, and tools/call without session ID or initialize handshake', async () => {
    // 1. server/discover (no initialize, no Mcp-Session-Id)
    const discoverRes = await worker.fetch(makeMcpV2Request('server/discover', {}, 1), testEnv, dummyCtx);
    expect(discoverRes.status).toBe(200);
    expect(discoverRes.headers.get('mcp-session-id')).toBeNull();
    const discoverJson = (await discoverRes.json()) as {
      result?: {
        supportedVersions?: string[];
        ttlMs?: number;
        cacheScope?: string;
        _meta?: Record<string, { name?: string }>;
      };
    };
    expect(discoverJson.result?.supportedVersions).toContain('2026-07-28');
    expect(discoverJson.result?.ttlMs).toBe(300_000);
    expect(discoverJson.result?.cacheScope).toBe('public');
    expect(discoverJson.result?._meta?.[SERVER_INFO_META_KEY]?.name).toBe('appstore-connect-mcp-server');

    // 2. tools/list (independent stateless request)
    const listRes = await worker.fetch(makeMcpV2Request('tools/list', {}, 2), testEnv, dummyCtx);
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      result?: { tools: Array<{ name: string }> };
    };
    const toolNames = listJson.result?.tools.map((t) => t.name) ?? [];

    // Existing tools + ASC 4.x tools ARE exposed
    expect(toolNames).toContain('list_apps');
    expect(toolNames).toContain('list_beta_groups');
    expect(toolNames).toContain('download_sales_report');
    expect(toolNames).toContain('list_webhooks');
    expect(toolNames).toContain('list_build_uploads');
    expect(toolNames).toContain('get_customer_review_summarizations');
    expect(toolNames).toContain('get_app_performance_overview');
    expect(toolNames).toContain('list_accessibility_declarations');
    expect(toolNames).toContain('list_app_tags');

    // macOS-only Xcode tool MUST NOT be exposed in Worker mode
    expect(toolNames).not.toContain('list_schemes');

    // 3. tools/call (independent stateless request with mocked ASC API fetch)
    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 'app-1',
              type: 'apps',
              attributes: { name: 'Test App', bundleId: 'com.example.test', sku: 'SKU1', primaryLocale: 'en-US' }
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const callRes = await worker.fetch(
      makeMcpV2Request('tools/call', { name: 'list_apps', arguments: { limit: 10 } }, 3),
      testEnv,
      dummyCtx
    );
    expect(callRes.status).toBe(200);
    const callJson = (await callRes.json()) as {
      result?: { content: Array<{ type: string; text: string }>; isError?: boolean };
    };
    expect(callJson.result?.isError).toBeUndefined();
    expect(callJson.result?.content?.[0]?.type).toBe('text');
    expect(callJson.result?.content?.[0]?.text).toContain('com.example.test');
  });

  it('includes list_schemes in local stdio server mode (enableXcodeTools: true)', async () => {
    const handler = createMcpHandler(
      (ctx) =>
        createServer(
          {
            keyId: 'TEST_KEY_ID',
            issuerId: 'TEST_ISSUER_ID',
            privateKey: privateKeyPem,
            enableXcodeTools: true
          },
          ctx
        ),
      { legacy: 'stateless' }
    );

    const listRes = await handler.fetch(makeMcpV2Request('tools/list', {}, 10));
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      result?: { tools: Array<{ name: string }> };
    };
    const toolNames = listJson.result?.tools.map((t) => t.name) ?? [];
    expect(toolNames).toContain('list_schemes');
    expect(toolNames).toContain('list_apps');
    expect(toolNames).toContain('list_webhooks');
  });
});
