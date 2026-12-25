import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { V4FeaturesHandlers } from '../handlers/v4-features.js';
import type { AppStoreConnectClient } from '../services/appstore-client.js';
import { wrapToolHandler } from '../utils/mcp-helpers.js';

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true
} as const;

const CREATE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true
} as const;

const UPDATE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true
} as const;

const DELETE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: true,
  openWorldHint: true
} as const;

const ascPlatformSchema = z.enum(['IOS', 'MAC_OS', 'TV_OS', 'VISION_OS']);
const limitSchema = z.number().int().min(1).max(200).optional();
const nonEmptyIdSchema = z.string().min(1);

const webhookEventTypeSchema = z.enum([
  'APP_STORE_VERSION_APP_VERSION_STATE_UPDATED',
  'BUILD_UPLOAD_STATE_UPDATED',
  'BUILD_BETA_DETAIL_EXTERNAL_BUILD_STATE_UPDATED',
  'BETA_FEEDBACK_CRASH_SUBMISSION_CREATED',
  'BETA_FEEDBACK_SCREENSHOT_SUBMISSION_CREATED',
  'BACKGROUND_ASSET_VERSION_STATE_UPDATED',
  'BACKGROUND_ASSET_VERSION_INTERNAL_BETA_RELEASE_CREATED',
  'BACKGROUND_ASSET_VERSION_EXTERNAL_BETA_RELEASE_STATE_UPDATED',
  'BACKGROUND_ASSET_VERSION_APP_STORE_RELEASE_STATE_UPDATED',
  'ALTERNATIVE_DISTRIBUTION_PACKAGE_VERSION_CREATED',
  'ALTERNATIVE_DISTRIBUTION_PACKAGE_AVAILABLE_UPDATED',
  'ALTERNATIVE_DISTRIBUTION_TERRITORY_AVAILABILITY_UPDATED'
]);

const accessibilityDeviceFamilySchema = z.enum([
  'IPHONE',
  'IPAD',
  'APPLE_TV',
  'APPLE_WATCH',
  'MAC',
  'VISION'
]);

const accessibilityCapabilitiesShape = {
  supportsAudioDescriptions: z.boolean().optional(),
  supportsCaptions: z.boolean().optional(),
  supportsDarkInterface: z.boolean().optional(),
  supportsDifferentiateWithoutColorAlone: z.boolean().optional(),
  supportsLargerText: z.boolean().optional(),
  supportsReducedMotion: z.boolean().optional(),
  supportsSufficientContrast: z.boolean().optional(),
  supportsVoiceControl: z.boolean().optional(),
  supportsVoiceover: z.boolean().optional()
};

export const v4ToolSchemas = {
  // Builds & Build Uploads (4.1+)
  list_builds: z.object({
    appId: nonEmptyIdSchema.optional().describe('Filter by App Store Connect app ID'),
    version: z.string().min(1).optional().describe('Filter by build version string'),
    processingState: z
      .enum(['PROCESSING', 'FAILED', 'INVALID', 'VALID'])
      .optional()
      .describe('Filter by build processing state'),
    expired: z.boolean().optional().describe('Filter by expired status'),
    buildAudienceType: z
      .enum(['INTERNAL_ONLY', 'APP_STORE_ELIGIBLE'])
      .optional()
      .describe('Filter by build audience type'),
    preReleaseVersion: z.string().min(1).optional().describe('Filter by prerelease version ID'),
    include: z.array(z.string().min(1)).optional().describe('Related resources to include'),
    sort: z.string().min(1).optional().describe('Sort field (e.g., -uploadedDate)'),
    limit: limitSchema.describe('Maximum number of builds to return (1-200)')
  }),

  list_build_uploads: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    cfBundleShortVersionString: z.string().min(1).optional().describe('Filter by CFBundleShortVersionString'),
    cfBundleVersion: z.string().min(1).optional().describe('Filter by CFBundleVersion'),
    platform: ascPlatformSchema.optional().describe('Filter by platform'),
    state: z
      .enum(['AWAITING_UPLOAD', 'PROCESSING', 'COMPLETE', 'FAILED'])
      .optional()
      .describe('Filter by build upload state'),
    limit: limitSchema.describe('Maximum number of build uploads to return (1-200)')
  }),

  get_build_upload: z.object({
    buildUploadId: nonEmptyIdSchema.describe('Build upload resource ID'),
    include: z
      .array(z.enum(['build', 'assetFile']))
      .optional()
      .describe('Related resources to include (build, assetFile)'),
    fields: z
      .object({
        buildUploads: z.array(z.string().min(1)).optional(),
        builds: z.array(z.string().min(1)).optional(),
        buildUploadFiles: z.array(z.string().min(1)).optional()
      })
      .optional()
      .describe('Sparse fieldset selection per resource type')
  }),

  create_build_upload: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    cfBundleShortVersionString: z.string().min(1).describe('Marketing version (CFBundleShortVersionString)'),
    cfBundleVersion: z.string().min(1).describe('Build number (CFBundleVersion)'),
    platform: ascPlatformSchema.describe('Target Apple platform')
  }),

  create_build_upload_file: z.object({
    buildUploadId: nonEmptyIdSchema.describe('Parent buildUpload resource ID'),
    assetType: z.enum(['ASSET', 'ASSET_DESCRIPTION', 'ASSET_SPI']).describe('Build upload file asset type'),
    fileName: z.string().min(1).describe('File name to upload'),
    fileSize: z.number().int().positive().describe('File size in bytes'),
    uti: z
      .enum([
        'com.apple.binary-property-list',
        'com.apple.ipa',
        'com.apple.pkg',
        'com.apple.xml-property-list',
        'com.pkware.zip-archive'
      ])
      .describe('Uniform Type Identifier (UTI) of the file')
  }),

  // Webhooks CRUD & Testing (4.0+)
  list_webhooks: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    fields: z.array(z.string().min(1)).optional().describe('Fields to return on webhooks'),
    limit: limitSchema.describe('Maximum number of webhooks to return (1-200)')
  }),

  create_webhook: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    name: z.string().min(1).describe('Human-readable webhook name'),
    url: z.string().url().describe('HTTPS endpoint URL to receive webhook events'),
    secret: z.string().min(1).describe('Shared secret used to sign webhook payloads'),
    enabled: z.boolean().describe('Whether the webhook is active'),
    eventTypes: z.array(webhookEventTypeSchema).min(1).describe('Event types subscribed by this webhook')
  }),

  update_webhook: z.object({
    webhookId: nonEmptyIdSchema.describe('Webhook resource ID'),
    name: z.string().min(1).optional().describe('Updated webhook name'),
    url: z.string().url().optional().describe('Updated endpoint URL'),
    secret: z.string().min(1).optional().describe('Updated signing secret'),
    enabled: z.boolean().optional().describe('Enable or disable the webhook'),
    eventTypes: z.array(webhookEventTypeSchema).min(1).optional().describe('Updated event type subscriptions')
  }),

  delete_webhook: z.object({
    webhookId: nonEmptyIdSchema.describe('Webhook resource ID to delete')
  }),

  test_webhook: z.object({
    webhookId: nonEmptyIdSchema.describe('Webhook resource ID to ping')
  }),

  list_webhook_deliveries: z.object({
    webhookId: nonEmptyIdSchema.describe('Webhook resource ID'),
    deliveryState: z
      .enum(['SUCCEEDED', 'FAILED', 'PENDING'])
      .optional()
      .describe('Filter by delivery state'),
    createdDateGreaterThanOrEqualTo: z
      .string()
      .min(1)
      .optional()
      .describe('ISO 8601 timestamp lower bound for createdDate'),
    limit: limitSchema.describe('Maximum number of deliveries to return (1-200)')
  }),

  // Customer Review Summarizations (4.0+)
  get_customer_review_summarizations: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    platform: ascPlatformSchema.describe('Required platform filter'),
    territory: z
      .union([z.string().min(1), z.array(z.string().min(1)).min(1)])
      .optional()
      .describe('Optional ISO 3166-1 alpha-3 territory code(s), e.g. USA, GBR'),
    include: z.array(z.enum(['territory'])).optional().describe('Related resources to include'),
    fields: z
      .object({
        customerReviewSummarizations: z.array(z.string().min(1)).optional(),
        territories: z.array(z.string().min(1)).optional()
      })
      .optional()
      .describe('Sparse fieldset selection'),
    limit: limitSchema.describe('Maximum number of summarizations to return (1-200)')
  }),

  // App Performance Overviews (4.5+)
  get_app_performance_overview: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    deviceType: z
      .array(z.string().min(1))
      .min(1)
      .optional()
      .describe('Optional deviceType filter values')
  }),

  // Accessibility Declarations (4.0+)
  list_accessibility_declarations: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    deviceFamily: accessibilityDeviceFamilySchema.optional().describe('Filter by device family'),
    state: z
      .enum(['DRAFT', 'PUBLISHED', 'REPLACED'])
      .optional()
      .describe('Filter by declaration state'),
    fields: z.array(z.string().min(1)).optional().describe('Fields to return on accessibilityDeclarations'),
    limit: limitSchema.describe('Maximum number of declarations to return (1-200)')
  }),

  get_accessibility_declaration: z.object({
    accessibilityDeclarationId: nonEmptyIdSchema.describe('Accessibility declaration resource ID'),
    fields: z.array(z.string().min(1)).optional().describe('Fields to return on accessibilityDeclarations')
  }),

  create_accessibility_declaration: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    deviceFamily: accessibilityDeviceFamilySchema.describe('Target device family'),
    ...accessibilityCapabilitiesShape
  }),

  update_accessibility_declaration: z.object({
    accessibilityDeclarationId: nonEmptyIdSchema.describe('Accessibility declaration resource ID'),
    publish: z.boolean().optional().describe('Set true to publish a draft declaration'),
    ...accessibilityCapabilitiesShape
  }),

  delete_accessibility_declaration: z.object({
    accessibilityDeclarationId: nonEmptyIdSchema.describe('Accessibility declaration resource ID to delete')
  }),

  // App Tags (4.0+)
  list_app_tags: z.object({
    appId: nonEmptyIdSchema.describe('App Store Connect app ID'),
    visibleInAppStore: z.boolean().optional().describe('Filter by visibility in the App Store'),
    sort: z.string().min(1).optional().describe('Sort field (e.g., name, -name)'),
    fields: z.array(z.string().min(1)).optional().describe('Fields to return on appTags'),
    limit: limitSchema.describe('Maximum number of app tags to return (1-200)')
  }),

  update_app_tag: z.object({
    appTagId: nonEmptyIdSchema.describe('App tag resource ID'),
    visibleInAppStore: z.boolean().describe('Whether the app tag is visible in the App Store')
  })
} as const;

export function registerV4Tools(server: McpServer, client: AppStoreConnectClient): void {
  const handlers = new V4FeaturesHandlers(client);

  // Builds & Build Uploads (4.1+)
  server.registerTool(
    'list_builds',
    {
      title: 'List Builds',
      description: 'List builds across apps or for a specific app with ASC 4.1+ filtering.',
      inputSchema: v4ToolSchemas.list_builds,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.listBuilds(args))
  );

  server.registerTool(
    'list_build_uploads',
    {
      title: 'List Build Uploads',
      description: 'List build uploads for an app (ASC API 4.1+).',
      inputSchema: v4ToolSchemas.list_build_uploads,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.listBuildUploads(args))
  );

  server.registerTool(
    'get_build_upload',
    {
      title: 'Get Build Upload',
      description: 'Get details of a specific build upload, optionally including build and assetFile.',
      inputSchema: v4ToolSchemas.get_build_upload,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.getBuildUpload(args))
  );

  server.registerTool(
    'create_build_upload',
    {
      title: 'Create Build Upload',
      description: 'Create a new build upload session for an app (ASC API 4.1+).',
      inputSchema: v4ToolSchemas.create_build_upload,
      annotations: CREATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.createBuildUpload(args))
  );

  server.registerTool(
    'create_build_upload_file',
    {
      title: 'Create Build Upload File',
      description: 'Reserve multi-part upload operations for a build upload file (ASC API 4.1+).',
      inputSchema: v4ToolSchemas.create_build_upload_file,
      annotations: CREATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.createBuildUploadFile(args))
  );

  // Webhooks CRUD & Testing (4.0+)
  server.registerTool(
    'list_webhooks',
    {
      title: 'List Webhooks',
      description: 'List webhooks configured for an app (ASC API 4.0+).',
      inputSchema: v4ToolSchemas.list_webhooks,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.listWebhooks(args))
  );

  server.registerTool(
    'create_webhook',
    {
      title: 'Create Webhook',
      description: 'Create a new App Store Connect webhook for an app (ASC API 4.0+).',
      inputSchema: v4ToolSchemas.create_webhook,
      annotations: CREATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.createWebhook(args))
  );

  server.registerTool(
    'update_webhook',
    {
      title: 'Update Webhook',
      description: 'Update an existing App Store Connect webhook configuration.',
      inputSchema: v4ToolSchemas.update_webhook,
      annotations: UPDATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.updateWebhook(args))
  );

  server.registerTool(
    'delete_webhook',
    {
      title: 'Delete Webhook',
      description: 'Delete an App Store Connect webhook.',
      inputSchema: v4ToolSchemas.delete_webhook,
      annotations: DELETE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.deleteWebhook(args))
  );

  server.registerTool(
    'test_webhook',
    {
      title: 'Test Webhook',
      description: 'Send a test ping event to an App Store Connect webhook (POST /v1/webhookPings).',
      inputSchema: v4ToolSchemas.test_webhook,
      annotations: CREATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.testWebhook(args))
  );

  server.registerTool(
    'list_webhook_deliveries',
    {
      title: 'List Webhook Deliveries',
      description: 'List recent delivery attempts and statuses for a webhook.',
      inputSchema: v4ToolSchemas.list_webhook_deliveries,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.listWebhookDeliveries(args))
  );

  // Customer Review Summarizations (4.0+)
  server.registerTool(
    'get_customer_review_summarizations',
    {
      title: 'Get Customer Review Summarizations',
      description: 'Get AI-generated customer review summarizations for an app by platform and territory (ASC API 4.0+).',
      inputSchema: v4ToolSchemas.get_customer_review_summarizations,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.getCustomerReviewSummarizations(args))
  );

  // App Performance Overviews (4.5+)
  server.registerTool(
    'get_app_performance_overview',
    {
      title: 'Get App Performance Overview',
      description: 'Get Xcode performance overview insights and top signatures for an app (ASC API 4.5+).',
      inputSchema: v4ToolSchemas.get_app_performance_overview,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.getAppPerformanceOverview(args))
  );

  // Accessibility Declarations (4.0+)
  server.registerTool(
    'list_accessibility_declarations',
    {
      title: 'List Accessibility Declarations',
      description: 'List accessibility declarations for an app (ASC API 4.0+).',
      inputSchema: v4ToolSchemas.list_accessibility_declarations,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.listAccessibilityDeclarations(args))
  );

  server.registerTool(
    'get_accessibility_declaration',
    {
      title: 'Get Accessibility Declaration',
      description: 'Get a single accessibility declaration by ID.',
      inputSchema: v4ToolSchemas.get_accessibility_declaration,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.getAccessibilityDeclaration(args))
  );

  server.registerTool(
    'create_accessibility_declaration',
    {
      title: 'Create Accessibility Declaration',
      description: 'Create an accessibility declaration for a device family on an app (ASC API 4.0+).',
      inputSchema: v4ToolSchemas.create_accessibility_declaration,
      annotations: CREATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.createAccessibilityDeclaration(args))
  );

  server.registerTool(
    'update_accessibility_declaration',
    {
      title: 'Update Accessibility Declaration',
      description: 'Update or publish an existing accessibility declaration.',
      inputSchema: v4ToolSchemas.update_accessibility_declaration,
      annotations: UPDATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.updateAccessibilityDeclaration(args))
  );

  server.registerTool(
    'delete_accessibility_declaration',
    {
      title: 'Delete Accessibility Declaration',
      description: 'Delete an accessibility declaration.',
      inputSchema: v4ToolSchemas.delete_accessibility_declaration,
      annotations: DELETE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.deleteAccessibilityDeclaration(args))
  );

  // App Tags (4.0+)
  server.registerTool(
    'list_app_tags',
    {
      title: 'List App Tags',
      description: 'List App Store tags for an app (ASC API 4.0+).',
      inputSchema: v4ToolSchemas.list_app_tags,
      annotations: READ_ONLY_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.listAppTags(args))
  );

  server.registerTool(
    'update_app_tag',
    {
      title: 'Update App Tag',
      description: 'Update whether an app tag is visible in the App Store (ASC API 4.0+).',
      inputSchema: v4ToolSchemas.update_app_tag,
      annotations: UPDATE_ANNOTATIONS
    },
    wrapToolHandler((args) => handlers.updateAppTag(args))
  );
}
