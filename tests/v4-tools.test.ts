import { McpServer } from '@modelcontextprotocol/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { V4FeaturesHandlers } from '../src/handlers/v4-features.js';
import { AppStoreConnectClient } from '../src/services/appstore-client.js';
import { registerV4Tools, v4ToolSchemas } from '../src/tools/v4-features.js';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function generateTestPrivateKeyPem(): Promise<string> {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  const base64 = arrayBufferToBase64(pkcs8);
  const lines = base64.match(/.{1,64}/g)?.join('\n') ?? base64;
  return `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`;
}

function jsonResponse(body: unknown, status = 200, contentType = 'application/json'): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': contentType }
  });
}

describe('ASC API 4.x tools & handlers', () => {
  let client: AppStoreConnectClient;
  let handlers: V4FeaturesHandlers;

  beforeAll(async () => {
    const privateKey = await generateTestPrivateKeyPem();
    client = new AppStoreConnectClient({
      keyId: 'TESTKEY123',
      issuerId: '00000000-0000-0000-0000-000000000000',
      privateKey
    });
    handlers = new V4FeaturesHandlers(client);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Builds & Build Uploads (4.1+)', () => {
    it('listBuilds sends GET /v1/builds with filters, include, sort, and limit', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: [{ id: 'b1', type: 'builds', attributes: { version: '42' } }] })
      );

      const res = await handlers.listBuilds({
        appId: 'app-1',
        version: '42',
        processingState: 'VALID',
        expired: false,
        buildAudienceType: 'APP_STORE_ELIGIBLE',
        preReleaseVersion: 'prv-1',
        include: ['app', 'preReleaseVersion'],
        sort: '-uploadedDate',
        limit: 50
      });

      expect(res.data).toHaveLength(1);
      const [url, init] = fetchMock.mock.calls[0];
      const parsed = new URL(String(url));
      expect(init?.method).toBe('GET');
      expect(parsed.pathname).toBe('/v1/builds');
      expect(parsed.searchParams.get('filter[app]')).toBe('app-1');
      expect(parsed.searchParams.get('filter[version]')).toBe('42');
      expect(parsed.searchParams.get('filter[processingState]')).toBe('VALID');
      expect(parsed.searchParams.get('filter[expired]')).toBe('false');
      expect(parsed.searchParams.get('filter[buildAudienceType]')).toBe('APP_STORE_ELIGIBLE');
      expect(parsed.searchParams.get('filter[preReleaseVersion]')).toBe('prv-1');
      expect(parsed.searchParams.get('include')).toBe('app,preReleaseVersion');
      expect(parsed.searchParams.get('sort')).toBe('-uploadedDate');
      expect(parsed.searchParams.get('limit')).toBe('50');
    });

    it('listBuildUploads sends GET /v1/apps/{id}/buildUploads with filters', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: [] })
      );

      await handlers.listBuildUploads({
        appId: 'app-1',
        cfBundleShortVersionString: '2.0.0',
        cfBundleVersion: '200',
        platform: 'VISION_OS',
        state: 'COMPLETE',
        limit: 25
      });

      const [url, init] = fetchMock.mock.calls[0];
      const parsed = new URL(String(url));
      expect(init?.method).toBe('GET');
      expect(parsed.pathname).toBe('/v1/apps/app-1/buildUploads');
      expect(parsed.searchParams.get('filter[cfBundleShortVersionString]')).toBe('2.0.0');
      expect(parsed.searchParams.get('filter[cfBundleVersion]')).toBe('200');
      expect(parsed.searchParams.get('filter[platform]')).toBe('VISION_OS');
      expect(parsed.searchParams.get('filter[state]')).toBe('COMPLETE');
      expect(parsed.searchParams.get('limit')).toBe('25');
    });

    it('getBuildUpload sends GET /v1/buildUploads/{id} with include and fields', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'bu-1', type: 'buildUploads' } })
      );

      await handlers.getBuildUpload({
        buildUploadId: 'bu-1',
        include: ['build', 'assetFile'],
        fields: { buildUploads: ['state', 'platform'] }
      });

      const [url] = fetchMock.mock.calls[0];
      const parsed = new URL(String(url));
      expect(parsed.pathname).toBe('/v1/buildUploads/bu-1');
      expect(parsed.searchParams.get('include')).toBe('build,assetFile');
      expect(parsed.searchParams.get('fields[buildUploads]')).toBe('state,platform');
    });

    it('createBuildUpload sends POST /v1/buildUploads with JSON:API payload', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'bu-2', type: 'buildUploads' } }, 201)
      );

      await handlers.createBuildUpload({
        appId: 'app-1',
        cfBundleShortVersionString: '1.2.3',
        cfBundleVersion: '123',
        platform: 'IOS'
      });

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/buildUploads');
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'buildUploads',
          attributes: {
            cfBundleShortVersionString: '1.2.3',
            cfBundleVersion: '123',
            platform: 'IOS'
          },
          relationships: {
            app: { data: { type: 'apps', id: 'app-1' } }
          }
        }
      });
    });

    it('createBuildUploadFile sends POST /v1/buildUploadFiles with JSON:API payload', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'buf-1', type: 'buildUploadFiles' } }, 201)
      );

      await handlers.createBuildUploadFile({
        buildUploadId: 'bu-2',
        assetType: 'ASSET',
        fileName: 'MyApp.ipa',
        fileSize: 1048576,
        uti: 'com.apple.ipa'
      });

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/buildUploadFiles');
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'buildUploadFiles',
          attributes: {
            assetType: 'ASSET',
            fileName: 'MyApp.ipa',
            fileSize: 1048576,
            uti: 'com.apple.ipa'
          },
          relationships: {
            buildUpload: { data: { type: 'buildUploads', id: 'bu-2' } }
          }
        }
      });
    });
  });

  describe('Webhooks CRUD & Testing (4.0+)', () => {
    it('listWebhooks sends GET /v1/apps/{id}/webhooks', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: [] })
      );

      await handlers.listWebhooks({
        appId: 'app-1',
        fields: ['name', 'url', 'enabled'],
        limit: 10
      });

      const parsed = new URL(String(fetchMock.mock.calls[0][0]));
      expect(parsed.pathname).toBe('/v1/apps/app-1/webhooks');
      expect(parsed.searchParams.get('fields[webhooks]')).toBe('name,url,enabled');
      expect(parsed.searchParams.get('limit')).toBe('10');
    });

    it('createWebhook sends POST /v1/webhooks', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'wh-1', type: 'webhooks' } }, 201)
      );

      await handlers.createWebhook({
        appId: 'app-1',
        name: 'CI Hook',
        url: 'https://example.com/asc-webhook',
        secret: 'super-secret',
        enabled: true,
        eventTypes: ['BUILD_UPLOAD_STATE_UPDATED']
      });

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/webhooks');
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'webhooks',
          attributes: {
            enabled: true,
            eventTypes: ['BUILD_UPLOAD_STATE_UPDATED'],
            name: 'CI Hook',
            secret: 'super-secret',
            url: 'https://example.com/asc-webhook'
          },
          relationships: {
            app: { data: { type: 'apps', id: 'app-1' } }
          }
        }
      });
    });

    it('updateWebhook sends PATCH /v1/webhooks/{id} with only defined attributes', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'wh-1', type: 'webhooks' } })
      );

      await handlers.updateWebhook({
        webhookId: 'wh-1',
        enabled: false,
        name: 'Paused Hook'
      });

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/webhooks/wh-1');
      expect(init?.method).toBe('PATCH');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'webhooks',
          id: 'wh-1',
          attributes: {
            enabled: false,
            name: 'Paused Hook'
          }
        }
      });
    });

    it('deleteWebhook sends DELETE /v1/webhooks/{id} and handles 204', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 204 })
      );

      const res = await handlers.deleteWebhook({ webhookId: 'wh-1' });
      expect(res).toEqual({ success: true, message: 'Webhook deleted successfully' });
      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/webhooks/wh-1');
      expect(init?.method).toBe('DELETE');
    });

    it('testWebhook sends POST /v1/webhookPings', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'ping-1', type: 'webhookPings' } }, 201)
      );

      await handlers.testWebhook({ webhookId: 'wh-1' });
      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/webhookPings');
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'webhookPings',
          relationships: {
            webhook: { data: { type: 'webhooks', id: 'wh-1' } }
          }
        }
      });
    });

    it('listWebhookDeliveries sends GET /v1/webhooks/{id}/deliveries', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: [] })
      );

      await handlers.listWebhookDeliveries({
        webhookId: 'wh-1',
        deliveryState: 'FAILED',
        createdDateGreaterThanOrEqualTo: '2026-12-01T00:00:00Z',
        limit: 20
      });

      const parsed = new URL(String(fetchMock.mock.calls[0][0]));
      expect(parsed.pathname).toBe('/v1/webhooks/wh-1/deliveries');
      expect(parsed.searchParams.get('filter[deliveryState]')).toBe('FAILED');
      expect(parsed.searchParams.get('filter[createdDateGreaterThanOrEqualTo]')).toBe(
        '2026-12-01T00:00:00Z'
      );
      expect(parsed.searchParams.get('limit')).toBe('20');
    });
  });

  describe('Customer Review Summarizations (4.0+) & Performance Overviews (4.5+)', () => {
    it('getCustomerReviewSummarizations sends GET /v1/apps/{id}/customerReviewSummarizations', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: [] })
      );

      await handlers.getCustomerReviewSummarizations({
        appId: 'app-1',
        platform: 'IOS',
        territory: ['USA', 'GBR'],
        include: ['territory'],
        fields: {
          customerReviewSummarizations: ['text', 'locale'],
          territories: ['currency']
        },
        limit: 30
      });

      const parsed = new URL(String(fetchMock.mock.calls[0][0]));
      expect(parsed.pathname).toBe('/v1/apps/app-1/customerReviewSummarizations');
      expect(parsed.searchParams.get('filter[platform]')).toBe('IOS');
      expect(parsed.searchParams.get('filter[territory]')).toBe('USA,GBR');
      expect(parsed.searchParams.get('include')).toBe('territory');
      expect(parsed.searchParams.get('fields[customerReviewSummarizations]')).toBe('text,locale');
      expect(parsed.searchParams.get('fields[territories]')).toBe('currency');
      expect(parsed.searchParams.get('limit')).toBe('30');
    });

    it('getAppPerformanceOverview sends GET /v1/apps/{id}/performanceOverviews and parses xcodeOverview JSON', async () => {
      const overview = { xcodeOverview: { categories: ['hangs', 'launches'] } };
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse(overview, 200, 'application/vnd.apple.xcode-overview+json')
      );

      const res = await handlers.getAppPerformanceOverview({
        appId: 'app-1',
        deviceType: ['iPhone16,2', 'iPad14,3']
      });

      expect(res).toEqual(overview);
      const parsed = new URL(String(fetchMock.mock.calls[0][0]));
      expect(parsed.pathname).toBe('/v1/apps/app-1/performanceOverviews');
      expect(parsed.searchParams.get('filter[deviceType]')).toBe('iPhone16,2,iPad14,3');
    });
  });

  describe('Accessibility Declarations (4.0+) & App Tags (4.0+)', () => {
    it('listAccessibilityDeclarations sends GET /v1/apps/{id}/accessibilityDeclarations', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: [] })
      );

      await handlers.listAccessibilityDeclarations({
        appId: 'app-1',
        deviceFamily: 'IPHONE',
        state: 'PUBLISHED',
        fields: ['deviceFamily', 'state'],
        limit: 15
      });

      const parsed = new URL(String(fetchMock.mock.calls[0][0]));
      expect(parsed.pathname).toBe('/v1/apps/app-1/accessibilityDeclarations');
      expect(parsed.searchParams.get('filter[deviceFamily]')).toBe('IPHONE');
      expect(parsed.searchParams.get('filter[state]')).toBe('PUBLISHED');
      expect(parsed.searchParams.get('fields[accessibilityDeclarations]')).toBe('deviceFamily,state');
      expect(parsed.searchParams.get('limit')).toBe('15');
    });

    it('getAccessibilityDeclaration sends GET /v1/accessibilityDeclarations/{id}', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'ad-1', type: 'accessibilityDeclarations' } })
      );

      await handlers.getAccessibilityDeclaration({
        accessibilityDeclarationId: 'ad-1',
        fields: ['supportsVoiceover']
      });

      const parsed = new URL(String(fetchMock.mock.calls[0][0]));
      expect(parsed.pathname).toBe('/v1/accessibilityDeclarations/ad-1');
      expect(parsed.searchParams.get('fields[accessibilityDeclarations]')).toBe('supportsVoiceover');
    });

    it('createAccessibilityDeclaration sends POST /v1/accessibilityDeclarations', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'ad-2', type: 'accessibilityDeclarations' } }, 201)
      );

      await handlers.createAccessibilityDeclaration({
        appId: 'app-1',
        deviceFamily: 'VISION',
        supportsVoiceover: true,
        supportsReducedMotion: true
      });

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/accessibilityDeclarations');
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'accessibilityDeclarations',
          attributes: {
            deviceFamily: 'VISION',
            supportsVoiceover: true,
            supportsReducedMotion: true
          },
          relationships: {
            app: { data: { type: 'apps', id: 'app-1' } }
          }
        }
      });
    });

    it('updateAccessibilityDeclaration sends PATCH /v1/accessibilityDeclarations/{id}', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'ad-2', type: 'accessibilityDeclarations' } })
      );

      await handlers.updateAccessibilityDeclaration({
        accessibilityDeclarationId: 'ad-2',
        publish: true,
        supportsCaptions: true
      });

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/accessibilityDeclarations/ad-2');
      expect(init?.method).toBe('PATCH');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'accessibilityDeclarations',
          id: 'ad-2',
          attributes: {
            publish: true,
            supportsCaptions: true
          }
        }
      });
    });

    it('deleteAccessibilityDeclaration sends DELETE /v1/accessibilityDeclarations/{id}', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 204 })
      );

      const res = await handlers.deleteAccessibilityDeclaration({
        accessibilityDeclarationId: 'ad-2'
      });

      expect(res).toEqual({
        success: true,
        message: 'Accessibility declaration deleted successfully'
      });
      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/accessibilityDeclarations/ad-2');
      expect(init?.method).toBe('DELETE');
    });

    it('listAppTags sends GET /v1/apps/{id}/appTags', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: [] })
      );

      await handlers.listAppTags({
        appId: 'app-1',
        visibleInAppStore: true,
        sort: 'name',
        fields: ['name', 'visibleInAppStore'],
        limit: 40
      });

      const parsed = new URL(String(fetchMock.mock.calls[0][0]));
      expect(parsed.pathname).toBe('/v1/apps/app-1/appTags');
      expect(parsed.searchParams.get('filter[visibleInAppStore]')).toBe('true');
      expect(parsed.searchParams.get('sort')).toBe('name');
      expect(parsed.searchParams.get('fields[appTags]')).toBe('name,visibleInAppStore');
      expect(parsed.searchParams.get('limit')).toBe('40');
    });

    it('updateAppTag sends PATCH /v1/appTags/{id}', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse({ data: { id: 'tag-1', type: 'appTags' } })
      );

      await handlers.updateAppTag({
        appTagId: 'tag-1',
        visibleInAppStore: false
      });

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toBe('/v1/appTags/tag-1');
      expect(init?.method).toBe('PATCH');
      expect(JSON.parse(String(init?.body))).toEqual({
        data: {
          type: 'appTags',
          id: 'tag-1',
          attributes: {
            visibleInAppStore: false
          }
        }
      });
    });
  });

  describe('Zod v4 input validation', () => {
    it('validates valid inputs and rejects invalid inputs across 4.x schemas', () => {
      expect(
        v4ToolSchemas.create_build_upload.safeParse({
          appId: 'app-1',
          cfBundleShortVersionString: '1.0',
          cfBundleVersion: '1',
          platform: 'VISION_OS'
        }).success
      ).toBe(true);

      expect(
        v4ToolSchemas.create_build_upload.safeParse({
          appId: '',
          cfBundleShortVersionString: '1.0',
          cfBundleVersion: '1',
          platform: 'ANDROID'
        }).success
      ).toBe(false);

      expect(
        v4ToolSchemas.create_build_upload_file.safeParse({
          buildUploadId: 'bu-1',
          assetType: 'ASSET',
          fileName: 'App.ipa',
          fileSize: 0,
          uti: 'com.apple.ipa'
        }).success
      ).toBe(false);

      expect(
        v4ToolSchemas.create_webhook.safeParse({
          appId: 'app-1',
          name: 'Hook',
          url: 'not-a-url',
          secret: 'sec',
          enabled: true,
          eventTypes: []
        }).success
      ).toBe(false);

      expect(
        v4ToolSchemas.get_customer_review_summarizations.safeParse({
          appId: 'app-1'
        }).success
      ).toBe(false);

      expect(
        v4ToolSchemas.list_builds.safeParse({
          limit: 201
        }).success
      ).toBe(false);

      expect(
        v4ToolSchemas.create_accessibility_declaration.safeParse({
          appId: 'app-1',
          deviceFamily: 'VISION',
          supportsVoiceover: true
        }).success
      ).toBe(true);

      expect(
        v4ToolSchemas.update_app_tag.safeParse({
          appTagId: 'tag-1',
          visibleInAppStore: 'yes'
        }).success
      ).toBe(false);
    });
  });

  describe('McpServer registration & error wrapping', () => {
    it('registers all 20 ASC 4.x tools with expected annotations', () => {
      const server = new McpServer({ name: 'test-server', version: '1.0.0' });
      const registerSpy = vi.spyOn(server, 'registerTool');

      registerV4Tools(server, client);

      expect(registerSpy).toHaveBeenCalledTimes(20);
      const registeredNames = registerSpy.mock.calls.map(([name]) => name);
      expect(registeredNames).toEqual([
        'list_builds',
        'list_build_uploads',
        'get_build_upload',
        'create_build_upload',
        'create_build_upload_file',
        'list_webhooks',
        'create_webhook',
        'update_webhook',
        'delete_webhook',
        'test_webhook',
        'list_webhook_deliveries',
        'get_customer_review_summarizations',
        'get_app_performance_overview',
        'list_accessibility_declarations',
        'get_accessibility_declaration',
        'create_accessibility_declaration',
        'update_accessibility_declaration',
        'delete_accessibility_declaration',
        'list_app_tags',
        'update_app_tag'
      ]);

      const deleteWebhookCall = registerSpy.mock.calls.find(([name]) => name === 'delete_webhook');
      expect(deleteWebhookCall?.[1].annotations).toEqual({
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: true
      });

      const listBuildsCall = registerSpy.mock.calls.find(([name]) => name === 'list_builds');
      expect(listBuildsCall?.[1].annotations).toEqual({
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
      });
    });

    it('wraps ASC API errors into CallToolResult with isError: true', async () => {
      const server = new McpServer({ name: 'test-server', version: '1.0.0' });
      const registerSpy = vi.spyOn(server, 'registerTool');
      registerV4Tools(server, client);

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse(
          {
            errors: [
              {
                id: 'err-1',
                status: '404',
                code: 'NOT_FOUND',
                title: 'Resource Not Found',
                detail: 'Build upload not found'
              }
            ]
          },
          404
        )
      );

      const getBuildUploadCall = registerSpy.mock.calls.find(([name]) => name === 'get_build_upload');
      const cb = getBuildUploadCall?.[2] as unknown as (args: { buildUploadId: string }) => Promise<any>;
      const result = await cb({ buildUploadId: 'missing-id' });

      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('App Store Connect API Error (404)');
      expect(result.content[0].text).toContain('Build upload not found');
    });
  });
});
