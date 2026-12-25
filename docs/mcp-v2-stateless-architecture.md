# MCP 2026-07-28 & Cloudflare Stateless MCP v2 Architecture

This document describes how `appstore-connect-mcp-server` implements the **MCP 2026-07-28** specification and **Cloudflare's stateless MCP v2** architecture (`blog.cloudflare.com/mcp-v2`), enabling zero-session, edge-native execution on Cloudflare Workers alongside Node.js stateless HTTP and local stdio transports.

---

## 1. MCP 2026-07-28 Specification Changes

The `2026-07-28` revision of the Model Context Protocol moves remote MCP transport from stateful, session-pinned SSE/Streamable HTTP connections to a **stateless protocol core**:

- **Stateless Protocol Core**: Each HTTP request is self-contained. The server does not maintain per-client session state in memory or external storage between requests.
- **No Initialization Handshake Required**: Clients speaking `2026-07-28` can invoke `tools/list`, `tools/call`, or `server/discover` directly without sending a preceding `initialize` / `notifications/initialized` sequence. Requests carry protocol metadata in the `_meta` envelope and `MCP-Protocol-Version: 2026-07-28`.
- **No `Mcp-Session-Id`**: Session identifiers (`Mcp-Session-Id`) are eliminated in the stateless core, removing the need for sticky routing or session affinity at load balancers and CDNs.
- **`server/discover`**: A first-class discovery method that returns server metadata, capabilities, and cacheable capability descriptors in a single round trip.
- **`cacheHints`**: Servers can advertise per-method caching directives so clients, gateways, and CDNs can cache read-only discovery responses:
  - In `src/server.ts`, `McpServer` is configured with:
    ```ts
    cacheHints: {
      'tools/list': { ttlMs: 300_000, cacheScope: 'public' },
      'server/discover': { ttlMs: 300_000, cacheScope: 'public' }
    }
    ```
- **`Mcp-Method` / `Mcp-Name` Header Routing**: Requests expose `Mcp-Method` (e.g., `tools/call`, `tools/list`, `server/discover`) and `Mcp-Name` (e.g., the target tool name) as HTTP headers. Edge proxies, WAFs, and rate limiters can inspect, route, or throttle calls without parsing the JSON-RPC body.
- **OAuth 2.1 Audience Validation**: Remote deployments using bearer auth can wrap `handler.fetch` with `requireBearerAuth({ verifier, expectedResource, requiredScopes, resourceMetadataUrl })` from `@modelcontextprotocol/server`, enforcing RFC 8707 `AuthInfo.resource` audience matching, token `expiresAt` validation, and RFC 9728 `WWW-Authenticate` metadata headers.

---

## 2. Cloudflare Stateless MCP v2 (`blog.cloudflare.com/mcp-v2`)

### Why Durable Objects and Sticky Sessions Are No Longer Needed

Under earlier MCP HTTP transports (v1 SSE and stateful Streamable HTTP), a remote MCP server had to:
1. Pin every client to the same compute instance using `Mcp-Session-Id`.
2. Persist `initialize` negotiation state and open SSE streams in **Durable Objects** on Cloudflare Workers.

With MCP `2026-07-28`, because there is no mandatory `initialize` handshake and no `Mcp-Session-Id`, **stateless Workers handle every request independently**. Any isolate in any Cloudflare data center can serve any request, eliminating Durable Object coordination overhead and cold-session bottlenecks.

### How `createMcpHandler` Works Per-Request

`@modelcontextprotocol/server` (`^2.6.0`) provides `createMcpHandler` with built-in `workerd` shims (`./_shims`) and `@cfworker/json-schema` validation:

```ts
const handler = createMcpHandler(
  (mcpCtx) => createServer(config, mcpCtx),
  { legacy: 'stateless' }
);
return handler.fetch(request);
```

- On each incoming HTTP `Request`, `createMcpHandler` invokes the factory `(mcpCtx) => createServer(config, mcpCtx)` to construct a lightweight `McpServer` instance, dispatches the JSON-RPC message, and returns a Web Standard `Response`.
- `{ legacy: 'stateless' }` allows older `2025-*` clients to interact without stateful session storage.

### Transport Entrypoints in This Repository

All three runtimes share the same `createServer(config, ctx)` factory in `src/server.ts`:

| Entrypoint | Runtime / Transport | Endpoint / Mode | Xcode Tools (`list_schemes`) | Key Dependencies |
| --- | --- | --- | --- | --- |
| `src/worker.ts` | Cloudflare Workers (`workerd`) | `POST /mcp`, `GET /health` | Disabled (`enableXcodeTools: false`) | `@modelcontextprotocol/server`, `@cloudflare/workers-types` |
| `src/http.ts` | Node.js 22+ stateless HTTP | `POST /mcp`, `GET /health` | Opt-in (`ENABLE_XCODE_TOOLS=true`) | `@modelcontextprotocol/server`, `@modelcontextprotocol/node` (`toNodeHandler`, `localhostHostValidation`, `localhostOriginValidation`) |
| `src/index.ts` | Node.js 22+ local stdio | `stdin` / `stdout` | Enabled (`enableXcodeTools: true`) | `@modelcontextprotocol/server/stdio` (`serveStdio`) |

- **`src/worker.ts`**: Reads `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_PRIVATE_KEY`, and optional `APP_STORE_CONNECT_VENDOR_NUMBER` from Cloudflare `Env`, validates config via `validateConfig`, and delegates `/mcp` requests to `createMcpHandler`. Configured via `wrangler.jsonc` (`compatibility_date: "2026-07-28"`).
- **`src/http.ts`**: Bridges Web Standard `createMcpHandler` to Node's `http.Server` via `toNodeHandler` from `@modelcontextprotocol/node`, enforcing `localhostHostValidation()` and `localhostOriginValidation()` on `/mcp`.
- **`src/index.ts`**: Uses `serveStdio(() => createServer(config))` from `@modelcontextprotocol/server/stdio`, supporting both `2026-07-28` and `2025` stdio clients. `src/handlers/xcode.ts` dynamically imports `node:child_process` and `node:fs` inside `listSchemes()` so Worker bundles never pull in Node built-ins.

---

## 3. WebCrypto ES256 JWT Auth & Web Standard Fetch / Gzip

To run identically on Cloudflare Workers (`workerd`) and Node.js 22+ without native or Node-only dependencies (`jsonwebtoken`, `axios`, `sharp`), the core client and auth layers use Web Standards exclusively:

### WebCrypto ES256 JWT (`src/services/auth.ts`)

- **Key Provisioning**:
  - `APP_STORE_CONNECT_PRIVATE_KEY`: Inline PEM PKCS#8 string (supports escaped `\n` newlines). **Required for Cloudflare Workers** and supported across all runtimes.
  - `APP_STORE_CONNECT_P8_PATH`: Filesystem path to a `.p8` file, supported in Node.js (`src/index.ts` and `src/http.ts`). Loaded lazily via dynamic `await import('node:fs/promises')` inside `resolvePrivateKeyPem()` so Worker bundlers (`esbuild` / `wrangler`) never bundle `node:fs`.
- **Signing**:
  1. Strips PEM headers/whitespace and base64-decodes the PKCS#8 key into an `ArrayBuffer`.
  2. Imports the key once and caches the `CryptoKey` promise via `crypto.subtle.importKey('pkcs8', pkcs8, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])`.
  3. Signs the JWT (`alg: 'ES256'`, `kid`, `iss`, `iat`, `exp` = `iat + 1200`, `aud: 'appstoreconnect-v1'`) using `crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, ...)`.

### Web Standard `fetch` & `DecompressionStream('gzip')` (`src/services/appstore-client.ts`)

- All App Store Connect API v1/v4 requests use global `fetch` with structured `AppStoreApiError` parsing (`status`, `errors`, `detail`).
- Sales and Finance report endpoints (`/v1/salesReports`, `/v1/financeReports`) return `Content-Type: application/a-gzip` (gzipped TSV). `AppStoreConnectClient.downloadReport()` sends `Accept: application/a-gzip`, inspects the response bytes for the gzip magic header (`0x1f 0x8b`), and decompresses inline using the Web Standard `DecompressionStream('gzip')` API—working identically in Cloudflare Workers and Node.js 22+ without `node:zlib`.
