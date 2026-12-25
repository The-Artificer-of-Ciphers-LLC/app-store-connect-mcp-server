import type { JsonApiListResponse, JsonApiRelationship, JsonApiResource, JsonApiSingleResponse } from './common.js';

// ============================================================================
// Common 4.x Enums
// ============================================================================

export type AscPlatform = 'IOS' | 'MAC_OS' | 'TV_OS' | 'VISION_OS';

// ============================================================================
// Builds & Build Uploads (ASC API 4.1+)
// ============================================================================

export type BuildProcessingState = 'PROCESSING' | 'FAILED' | 'INVALID' | 'VALID';
export type BuildAudienceType = 'INTERNAL_ONLY' | 'APP_STORE_ELIGIBLE';

export interface BuildAttributes {
  version?: string;
  uploadedDate?: string;
  expirationDate?: string;
  expired?: boolean;
  minOsVersion?: string;
  lsMinimumSystemVersion?: string;
  computedMinMacOsVersion?: string;
  iconAssetToken?: {
    templateUrl?: string;
    width?: number;
    height?: number;
  };
  processingState?: BuildProcessingState;
  buildAudienceType?: BuildAudienceType;
  usesNonExemptEncryption?: boolean;
}

export type Build = JsonApiResource<'builds', BuildAttributes>;
export type ListBuildsResponse = JsonApiListResponse<Build>;

export type BuildUploadState = 'AWAITING_UPLOAD' | 'PROCESSING' | 'COMPLETE' | 'FAILED';

export interface BuildUploadAttributes {
  cfBundleShortVersionString: string;
  cfBundleVersion: string;
  createdDate?: string;
  state?: {
    state?: BuildUploadState;
    errors?: Array<{ code?: string; description?: string }>;
    warnings?: Array<{ code?: string; description?: string }>;
    infos?: Array<{ code?: string; description?: string }>;
  };
  platform: AscPlatform;
  uploadedDate?: string;
}

export type BuildUpload = JsonApiResource<'buildUploads', BuildUploadAttributes>;
export type BuildUploadResponse = JsonApiSingleResponse<BuildUpload>;
export type ListBuildUploadsResponse = JsonApiListResponse<BuildUpload>;

export interface CreateBuildUploadRequest {
  data: {
    type: 'buildUploads';
    attributes: {
      cfBundleShortVersionString: string;
      cfBundleVersion: string;
      platform: AscPlatform;
    };
    relationships: {
      app: {
        data: {
          type: 'apps';
          id: string;
        };
      };
    };
  };
}

export type BuildUploadFileAssetType = 'ASSET' | 'ASSET_DESCRIPTION' | 'ASSET_SPI';
export type BuildUploadFileUti =
  | 'com.apple.binary-property-list'
  | 'com.apple.ipa'
  | 'com.apple.pkg'
  | 'com.apple.xml-property-list'
  | 'com.pkware.zip-archive';

export interface BuildUploadFileAttributes {
  assetDeliveryState?: {
    state?: 'AWAITING_UPLOAD' | 'UPLOAD_COMPLETE' | 'COMPLETE' | 'FAILED';
    errors?: Array<{ code?: string; description?: string }>;
    warnings?: Array<{ code?: string; description?: string }>;
  };
  assetToken?: string;
  assetType?: BuildUploadFileAssetType;
  fileName?: string;
  fileSize?: number;
  sourceFileChecksums?: {
    file?: { hash?: string; algorithm?: 'MD5' | 'SHA_256' };
    composite?: { hash?: string; algorithm?: 'MD5' | 'SHA_256' };
  };
  uploadOperations?: Array<{
    method?: string;
    url?: string;
    length?: number;
    offset?: number;
    requestHeaders?: Array<{ name: string; value: string }>;
  }>;
  uti?: BuildUploadFileUti;
  uploaded?: boolean;
}

export type BuildUploadFile = JsonApiResource<'buildUploadFiles', BuildUploadFileAttributes>;
export type BuildUploadFileResponse = JsonApiSingleResponse<BuildUploadFile>;

export interface CreateBuildUploadFileRequest {
  data: {
    type: 'buildUploadFiles';
    attributes: {
      assetType: BuildUploadFileAssetType;
      fileName: string;
      fileSize: number;
      uti: BuildUploadFileUti;
    };
    relationships: {
      buildUpload: {
        data: {
          type: 'buildUploads';
          id: string;
        };
      };
    };
  };
}

// ============================================================================
// Webhooks CRUD & Testing (ASC API 4.0+)
// ============================================================================

export type WebhookEventType =
  | 'APP_STORE_VERSION_APP_VERSION_STATE_UPDATED'
  | 'BUILD_UPLOAD_STATE_UPDATED'
  | 'BUILD_BETA_DETAIL_EXTERNAL_BUILD_STATE_UPDATED'
  | 'BETA_FEEDBACK_CRASH_SUBMISSION_CREATED'
  | 'BETA_FEEDBACK_SCREENSHOT_SUBMISSION_CREATED'
  | 'BACKGROUND_ASSET_VERSION_STATE_UPDATED'
  | 'BACKGROUND_ASSET_VERSION_INTERNAL_BETA_RELEASE_CREATED'
  | 'BACKGROUND_ASSET_VERSION_EXTERNAL_BETA_RELEASE_STATE_UPDATED'
  | 'BACKGROUND_ASSET_VERSION_APP_STORE_RELEASE_STATE_UPDATED'
  | 'ALTERNATIVE_DISTRIBUTION_PACKAGE_VERSION_CREATED'
  | 'ALTERNATIVE_DISTRIBUTION_PACKAGE_AVAILABLE_UPDATED'
  | 'ALTERNATIVE_DISTRIBUTION_TERRITORY_AVAILABILITY_UPDATED';

export interface WebhookAttributes {
  enabled: boolean;
  eventTypes: WebhookEventType[];
  name: string;
  url: string;
}

export type Webhook = JsonApiResource<'webhooks', WebhookAttributes>;
export type WebhookResponse = JsonApiSingleResponse<Webhook>;
export type ListWebhooksResponse = JsonApiListResponse<Webhook>;

export interface CreateWebhookRequest {
  data: {
    type: 'webhooks';
    attributes: {
      enabled: boolean;
      eventTypes: WebhookEventType[];
      name: string;
      secret: string;
      url: string;
    };
    relationships: {
      app: {
        data: {
          type: 'apps';
          id: string;
        };
      };
    };
  };
}

export interface UpdateWebhookRequest {
  data: {
    type: 'webhooks';
    id: string;
    attributes: {
      enabled?: boolean;
      eventTypes?: WebhookEventType[];
      name?: string;
      secret?: string;
      url?: string;
    };
  };
}

export type WebhookPing = JsonApiResource<'webhookPings', Record<string, never>>;
export type WebhookPingResponse = JsonApiSingleResponse<WebhookPing>;

export interface CreateWebhookPingRequest {
  data: {
    type: 'webhookPings';
    relationships: {
      webhook: {
        data: {
          type: 'webhooks';
          id: string;
        };
      };
    };
  };
}

export type WebhookDeliveryState = 'SUCCEEDED' | 'FAILED' | 'PENDING';

export interface WebhookDeliveryAttributes {
  createdDate?: string;
  deliveryState?: WebhookDeliveryState;
  errorMessage?: string;
  redelivery?: boolean;
  sentDate?: string;
  request?: {
    url?: string;
  };
  response?: {
    httpStatusCode?: number;
    body?: string;
  };
}

export type WebhookDelivery = JsonApiResource<'webhookDeliveries', WebhookDeliveryAttributes>;
export type ListWebhookDeliveriesResponse = JsonApiListResponse<WebhookDelivery>;

// ============================================================================
// Customer Review Summarizations (ASC API 4.0+)
// ============================================================================

export interface CustomerReviewSummarizationAttributes {
  createdDate?: string;
  locale?: string;
  platform?: AscPlatform;
  text?: string;
}

export type CustomerReviewSummarization = JsonApiResource<
  'customerReviewSummarizations',
  CustomerReviewSummarizationAttributes,
  { territory?: JsonApiRelationship<'territories'> }
>;

export type ListCustomerReviewSummarizationsResponse = JsonApiListResponse<CustomerReviewSummarization>;

// ============================================================================
// App Performance Overviews (ASC API 4.5+)
// ============================================================================

export interface AppPerformanceOverviewResponse {
  xcodeOverview?: Record<string, unknown>;
  [key: string]: unknown;
}

// ============================================================================
// Accessibility Declarations (ASC API 4.0+)
// ============================================================================

export type AccessibilityDeviceFamily =
  | 'IPHONE'
  | 'IPAD'
  | 'APPLE_TV'
  | 'APPLE_WATCH'
  | 'MAC'
  | 'VISION';

export type AccessibilityDeclarationState = 'DRAFT' | 'PUBLISHED' | 'REPLACED';

export interface AccessibilityDeclarationAttributes {
  deviceFamily: AccessibilityDeviceFamily;
  state?: AccessibilityDeclarationState;
  supportsAudioDescriptions?: boolean;
  supportsCaptions?: boolean;
  supportsDarkInterface?: boolean;
  supportsDifferentiateWithoutColorAlone?: boolean;
  supportsLargerText?: boolean;
  supportsReducedMotion?: boolean;
  supportsSufficientContrast?: boolean;
  supportsVoiceControl?: boolean;
  supportsVoiceover?: boolean;
}

export type AccessibilityDeclaration = JsonApiResource<
  'accessibilityDeclarations',
  AccessibilityDeclarationAttributes
>;
export type AccessibilityDeclarationResponse = JsonApiSingleResponse<AccessibilityDeclaration>;
export type ListAccessibilityDeclarationsResponse = JsonApiListResponse<AccessibilityDeclaration>;

export interface CreateAccessibilityDeclarationRequest {
  data: {
    type: 'accessibilityDeclarations';
    attributes: Omit<AccessibilityDeclarationAttributes, 'state'>;
    relationships: {
      app: {
        data: {
          type: 'apps';
          id: string;
        };
      };
    };
  };
}

export interface UpdateAccessibilityDeclarationRequest {
  data: {
    type: 'accessibilityDeclarations';
    id: string;
    attributes: Partial<Omit<AccessibilityDeclarationAttributes, 'deviceFamily' | 'state'>> & {
      publish?: boolean;
    };
  };
}

// ============================================================================
// App Tags (ASC API 4.0+)
// ============================================================================

export interface AppTagAttributes {
  name?: string;
  visibleInAppStore?: boolean;
}

export type AppTag = JsonApiResource<
  'appTags',
  AppTagAttributes,
  { territories?: JsonApiRelationship<'territories'> }
>;
export type AppTagResponse = JsonApiSingleResponse<AppTag>;
export type ListAppTagsResponse = JsonApiListResponse<AppTag>;

export interface UpdateAppTagRequest {
  data: {
    type: 'appTags';
    id: string;
    attributes: {
      visibleInAppStore: boolean;
    };
  };
}
