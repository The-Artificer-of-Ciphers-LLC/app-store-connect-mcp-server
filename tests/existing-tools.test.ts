import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { gzipSync } from 'node:zlib';
import { McpServer } from '@modelcontextprotocol/server';
import { AppStoreConnectClient } from '../src/services/appstore-client.js';
import { AppHandlers } from '../src/handlers/apps.js';
import { BetaHandlers } from '../src/handlers/beta.js';
import { BundleHandlers } from '../src/handlers/bundles.js';
import { DeviceHandlers } from '../src/handlers/devices.js';
import { UserHandlers } from '../src/handlers/users.js';
import { AnalyticsHandlers } from '../src/handlers/analytics.js';
import { LocalizationHandlers } from '../src/handlers/localizations.js';
import { XcodeHandlers } from '../src/handlers/xcode.js';
import { registerAppTools } from '../src/tools/apps.js';
import { registerBetaTools } from '../src/tools/beta.js';
import { registerBundleTools } from '../src/tools/bundles.js';
import { registerDeviceTools } from '../src/tools/devices.js';
import { registerUserTools } from '../src/tools/users.js';
import { registerAnalyticsTools } from '../src/tools/analytics.js';
import { registerLocalizationTools } from '../src/tools/localizations.js';
import { registerXcodeTools } from '../src/tools/xcode.js';
import type { AppStoreConnectConfig } from '../src/types/common.js';

async function generateTestPem(): Promise<string> {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  const b64 = Buffer.from(pkcs8).toString('base64');
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64;
  return `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`;
}

interface RegisteredToolRecord {
  name: string;
  config: {
    description?: string;
    inputSchema: { safeParse: (input: unknown) => { success: boolean; data?: unknown; error?: unknown } };
    annotations?: Record<string, unknown>;
  };
  handler: (args: any) => Promise<any>;
}

function createMockServer() {
  const tools = new Map<string, RegisteredToolRecord>();
  const server = {
    registerTool: vi.fn((name: string, config: any, handler: (args: any) => Promise<any>) => {
      tools.set(name, { name, config, handler });
    })
  } as unknown as McpServer;
  return { server, tools };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

describe('Existing ASC 4.6.1 handlers, schemas, and MCP v2 tools', () => {
  let client: AppStoreConnectClient;
  let config: AppStoreConnectConfig;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const privateKey = await generateTestPem();
    config = {
      keyId: 'TEST_KEY_ID',
      issuerId: 'TEST_ISSUER_ID',
      privateKey,
      vendorNumber: '88001122'
    };
    client = new AppStoreConnectClient(config);
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('Apps domain (ASC 4.x)', () => {
    it('listApps passes filter[bundleId] and limit', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [{ id: 'app-1', type: 'apps', attributes: { name: 'Demo', bundleId: 'com.example.demo', sku: 'SKU1', primaryLocale: 'en-US' } }] }));

      const handlers = new AppHandlers(client);
      const res = await handlers.listApps({ bundleId: 'com.example.demo', limit: 25 });

      expect(res.data).toHaveLength(1);
      const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
      expect(calledUrl.pathname).toBe('/v1/apps');
      expect(calledUrl.searchParams.get('filter[bundleId]')).toBe('com.example.demo');
      expect(calledUrl.searchParams.get('limit')).toBe('25');
    });

    it('getAppInfo passes 4.x include options', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: { id: 'app-1', type: 'apps', attributes: { name: 'Demo', bundleId: 'com.example.demo', sku: 'SKU1', primaryLocale: 'en-US' } } }));

      const handlers = new AppHandlers(client);
      await handlers.getAppInfo({
        appId: 'app-1',
        include: ['retentionMessages', 'inAppPurchasesV2', 'appCustomProductPages', 'androidToIosAppMappingDetails']
      });

      const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
      expect(calledUrl.pathname).toBe('/v1/apps/app-1');
      expect(calledUrl.searchParams.get('include')).toBe(
        'retentionMessages,inAppPurchasesV2,appCustomProductPages,androidToIosAppMappingDetails'
      );
    });

    it('registerAppTools validates 4.x includes and rejects removed 3.2 includes', async () => {
      const { server, tools } = createMockServer();
      registerAppTools(server, client);

      expect(tools.has('list_apps')).toBe(true);
      expect(tools.has('get_app_info')).toBe(true);

      const listSchema = tools.get('list_apps')!.config.inputSchema;
      expect(listSchema.safeParse({ bundleId: 'com.example.app', limit: 10 }).success).toBe(true);

      const infoSchema = tools.get('get_app_info')!.config.inputSchema;
      expect(infoSchema.safeParse({ appId: '1', include: ['retentionMessages', 'appStoreIcon'] }).success).toBe(true);
      expect(infoSchema.safeParse({ appId: '1', include: ['availableTerritories'] }).success).toBe(false);
      expect(infoSchema.safeParse({ appId: '1', include: ['preOrder'] }).success).toBe(false);
      expect(infoSchema.safeParse({ appId: '1', include: ['prices'] }).success).toBe(false);
    });
  });

  describe('Beta domain (ASC 4.x + Web Standard image download)', () => {
    it('listBetaGroups supports appId, isInternalGroup, name, publicLinkEnabled filters', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      const handlers = new BetaHandlers(client);
      await handlers.listBetaGroups({
        limit: 50,
        appId: 'app-123',
        isInternalGroup: false,
        name: 'External Testers',
        publicLinkEnabled: true
      });

      const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
      expect(calledUrl.pathname).toBe('/v1/betaGroups');
      expect(calledUrl.searchParams.get('filter[app]')).toBe('app-123');
      expect(calledUrl.searchParams.get('filter[isInternalGroup]')).toBe('false');
      expect(calledUrl.searchParams.get('filter[name]')).toBe('External Testers');
      expect(calledUrl.searchParams.get('filter[publicLinkEnabled]')).toBe('true');
    });

    it('addTesterToGroup returns single BetaTesterResponse with relationships', async () => {
      const testerPayload = {
        data: {
          id: 'tester-1',
          type: 'betaTesters',
          attributes: {
            firstName: 'Ada',
            lastName: 'Lovelace',
            email: 'ada@example.com',
            inviteType: 'EMAIL'
          },
          relationships: {
            betaGroups: { data: [{ id: 'grp-1', type: 'betaGroups' }] }
          }
        }
      };
      fetchMock.mockResolvedValueOnce(jsonResponse(testerPayload, 201));

      const handlers = new BetaHandlers(client);
      const res = await handlers.addTesterToGroup({
        groupId: 'grp-1',
        email: 'ada@example.com',
        firstName: 'Ada',
        lastName: 'Lovelace'
      });

      expect(res.data.id).toBe('tester-1');
      expect(res.data.relationships?.betaGroups?.data).toEqual([{ id: 'grp-1', type: 'betaGroups' }]);
    });

    it('getBetaFeedbackScreenshot downloads image with fetch + Uint8Array base64 and returns CallToolResult without toolResult', async () => {
      const submissionResponse = {
        data: {
          id: 'fb-1',
          type: 'betaFeedbackScreenshotSubmissions',
          attributes: {
            comment: 'Button clipped',
            screenshots: [{ url: 'https://cdn.example.com/shot.png', width: 1179, height: 2556 }]
          }
        }
      };
      const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

      fetchMock
        .mockResolvedValueOnce(jsonResponse(submissionResponse))
        .mockResolvedValueOnce(
          new Response(pngBytes, {
            status: 200,
            headers: { 'content-type': 'image/png' }
          })
        );

      const { server, tools } = createMockServer();
      registerBetaTools(server, client);

      const result = await tools.get('get_beta_feedback_screenshot')!.handler({
        feedbackId: 'fb-1',
        downloadScreenshot: true
      });

      expect(result).not.toHaveProperty('toolResult');
      expect(Array.isArray(result.content)).toBe(true);
      expect(result.content.some((c: any) => c.type === 'image' && c.mimeType === 'image/png' && c.data === Buffer.from(pngBytes).toString('base64'))).toBe(true);
    });
  });

  describe('Bundles, Devices, and Users domains', () => {
    it('DeviceHandlers & registerDeviceTools support APPLE_VISION_PRO', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      const { server, tools } = createMockServer();
      registerDeviceTools(server, client);

      const schema = tools.get('list_devices')!.config.inputSchema;
      expect(schema.safeParse({ filter: { deviceClass: 'APPLE_VISION_PRO' } }).success).toBe(true);

      const handlers = new DeviceHandlers(client);
      await handlers.listDevices({ filter: { deviceClass: 'APPLE_VISION_PRO' } });

      const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
      expect(calledUrl.searchParams.get('filter[deviceClass]')).toBe('APPLE_VISION_PRO');
    });

    it('UserHandlers & registerUserTools retain ACCESS_TO_REPORTS with deprecation note', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      const { server, tools } = createMockServer();
      registerUserTools(server, client);

      const schema = tools.get('list_users')!.config.inputSchema;
      expect(schema.safeParse({ filter: { roles: ['ADMIN', 'ACCESS_TO_REPORTS'] } }).success).toBe(true);

      const handlers = new UserHandlers(client);
      await handlers.listUsers({ filter: { roles: ['ADMIN'] } });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('BundleHandlers & registerBundleTools register all 5 bundle tools', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      const { server, tools } = createMockServer();
      registerBundleTools(server, client);

      expect([...tools.keys()]).toEqual([
        'create_bundle_id',
        'list_bundle_ids',
        'get_bundle_id_info',
        'enable_bundle_capability',
        'disable_bundle_capability'
      ]);

      const handlers = new BundleHandlers(client);
      await handlers.listBundleIds({ filter: { platform: 'IOS' } });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('Analytics & gzipped TSV report decompression', () => {
    it('downloadSalesReport decompresses gzipped TSV and passes version + 4.x reportType', async () => {
      const tsv = 'Provider\tSKU\tUnits\nAPPLE\tSKU1\t42\n';
      const gzipped = gzipSync(Buffer.from(tsv, 'utf8'));

      fetchMock.mockResolvedValueOnce(
        new Response(gzipped, {
          status: 200,
          headers: { 'content-type': 'application/a-gzip' }
        })
      );

      const handlers = new AnalyticsHandlers(client, config);
      const res = await handlers.downloadSalesReport({
        reportDate: '2026-12-01',
        reportType: 'SUBSCRIPTION',
        reportSubType: 'SUMMARY_TERRITORY',
        frequency: 'DAILY',
        version: '1_3'
      });

      expect(res.data).toBe(tsv);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      const parsed = new URL(url);
      expect(parsed.pathname).toBe('/v1/salesReports');
      expect(parsed.searchParams.get('filter[reportType]')).toBe('SUBSCRIPTION');
      expect(parsed.searchParams.get('filter[reportSubType]')).toBe('SUMMARY_TERRITORY');
      expect(parsed.searchParams.get('filter[version]')).toBe('1_3');
      expect((init.headers as Record<string, string>)['Accept']).toBe('application/a-gzip');
    });

    it('downloadFinanceReport requires reportType and decompresses gzipped TSV', async () => {
      const tsv = 'Start Date\tEnd Date\tAmount\n12/01/2026\t12/31/2026\t100.00\n';
      const gzipped = gzipSync(Buffer.from(tsv, 'utf8'));

      fetchMock.mockResolvedValueOnce(
        new Response(gzipped, {
          status: 200,
          headers: { 'content-type': 'application/a-gzip' }
        })
      );

      const handlers = new AnalyticsHandlers(client, config);
      const res = await handlers.downloadFinanceReport({
        reportDate: '2026-12',
        regionCode: 'US',
        reportType: 'FINANCE_DETAIL'
      });

      expect(res.data).toBe(tsv);
      const parsed = new URL(fetchMock.mock.calls[0][0] as string);
      expect(parsed.pathname).toBe('/v1/financeReports');
      expect(parsed.searchParams.get('filter[reportType]')).toBe('FINANCE_DETAIL');
      expect(parsed.searchParams.get('filter[regionCode]')).toBe('US');
    });

    it('registerAnalyticsTools conditionally registers sales/finance tools based on vendorNumber', () => {
      const withoutVendor = createMockServer();
      registerAnalyticsTools(withoutVendor.server, client, { ...config, vendorNumber: undefined });
      expect(withoutVendor.tools.has('download_sales_report')).toBe(false);
      expect(withoutVendor.tools.has('download_finance_report')).toBe(false);

      const withVendor = createMockServer();
      registerAnalyticsTools(withVendor.server, client, config);
      expect(withVendor.tools.has('download_sales_report')).toBe(true);
      expect(withVendor.tools.has('download_finance_report')).toBe(true);

      const financeSchema = withVendor.tools.get('download_finance_report')!.config.inputSchema;
      expect(financeSchema.safeParse({ reportDate: '2026-12', regionCode: 'US' }).success).toBe(false);
      expect(
        financeSchema.safeParse({ reportDate: '2026-12', regionCode: 'US', reportType: 'FINANCIAL' }).success
      ).toBe(true);
    });
  });

  describe('Localizations & App Store Versions (ASC 4.x)', () => {
    it('listAppStoreVersions supports VISION_OS and appVersionState', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      const { server, tools } = createMockServer();
      registerLocalizationTools(server, client);

      const schema = tools.get('list_app_store_versions')!.config.inputSchema;
      expect(
        schema.safeParse({
          appId: 'app-1',
          filter: { platform: 'VISION_OS', appVersionState: 'READY_FOR_DISTRIBUTION' }
        }).success
      ).toBe(true);

      const handlers = new LocalizationHandlers(client);
      await handlers.listAppStoreVersions({
        appId: 'app-1',
        filter: { platform: 'VISION_OS', appVersionState: 'READY_FOR_DISTRIBUTION' }
      });

      const parsed = new URL(fetchMock.mock.calls[0][0] as string);
      expect(parsed.searchParams.get('filter[platform]')).toBe('VISION_OS');
      expect(parsed.searchParams.get('filter[appVersionState]')).toBe('READY_FOR_DISTRIBUTION');
    });
  });

  describe('Xcode tools (dynamic Node built-in imports)', () => {
    it('registerXcodeTools registers list_schemes and returns error CallToolResult on invalid path', async () => {
      const { server, tools } = createMockServer();
      registerXcodeTools(server);

      expect(tools.has('list_schemes')).toBe(true);
      const res = await tools.get('list_schemes')!.handler({ projectPath: '/nonexistent/App.xcodeproj' });
      expect(res.isError).toBe(true);
      expect(res.content[0].text).toContain('does not exist');

      const handler = new XcodeHandlers();
      await expect(handler.listSchemes({ projectPath: '' })).rejects.toThrow('Project path is required');
    });
  });
});
