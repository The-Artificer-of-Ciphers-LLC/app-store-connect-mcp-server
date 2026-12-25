import { AppStoreConnectClient } from '../services/appstore-client.js';
import {
  buildFieldParams,
  buildFilterParams,
  sanitizeLimit,
  validateRequired
} from '../utils/validation.js';
import type {
  AccessibilityDeclarationResponse,
  AccessibilityDeviceFamily,
  AccessibilityDeclarationState,
  AppPerformanceOverviewResponse,
  AppTagResponse,
  AscPlatform,
  BuildAudienceType,
  BuildProcessingState,
  BuildUploadFileAssetType,
  BuildUploadFileResponse,
  BuildUploadFileUti,
  BuildUploadResponse,
  BuildUploadState,
  CreateAccessibilityDeclarationRequest,
  CreateBuildUploadFileRequest,
  CreateBuildUploadRequest,
  CreateWebhookPingRequest,
  CreateWebhookRequest,
  ListAccessibilityDeclarationsResponse,
  ListAppTagsResponse,
  ListBuildUploadsResponse,
  ListBuildsResponse,
  ListCustomerReviewSummarizationsResponse,
  ListWebhookDeliveriesResponse,
  ListWebhooksResponse,
  UpdateAccessibilityDeclarationRequest,
  UpdateAppTagRequest,
  UpdateWebhookRequest,
  WebhookDeliveryState,
  WebhookEventType,
  WebhookPingResponse,
  WebhookResponse
} from '../types/v4-features.js';

function assignDefined<T extends Record<string, unknown>>(source: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) {
      result[key as keyof T] = value as T[keyof T];
    }
  }
  return result;
}

export class V4FeaturesHandlers {
  constructor(private client: AppStoreConnectClient) {}

  // ==========================================================================
  // Builds & Build Uploads (ASC API 4.1+)
  // ==========================================================================

  async listBuilds(args: {
    appId?: string;
    version?: string;
    processingState?: BuildProcessingState;
    expired?: boolean;
    buildAudienceType?: BuildAudienceType;
    preReleaseVersion?: string;
    include?: string[];
    sort?: string;
    limit?: number;
  } = {}): Promise<ListBuildsResponse> {
    const {
      appId,
      version,
      processingState,
      expired,
      buildAudienceType,
      preReleaseVersion,
      include,
      sort,
      limit
    } = args;

    const params: Record<string, unknown> = {
      limit: sanitizeLimit(limit),
      ...buildFilterParams({
        app: appId,
        version,
        processingState,
        expired,
        buildAudienceType,
        preReleaseVersion
      })
    };

    if (include?.length) {
      params.include = include.join(',');
    }
    if (sort) {
      params.sort = sort;
    }

    return this.client.get<ListBuildsResponse>('/builds', params);
  }

  async listBuildUploads(args: {
    appId: string;
    cfBundleShortVersionString?: string;
    cfBundleVersion?: string;
    platform?: AscPlatform;
    state?: BuildUploadState;
    limit?: number;
  }): Promise<ListBuildUploadsResponse> {
    validateRequired(args, ['appId']);
    const { appId, cfBundleShortVersionString, cfBundleVersion, platform, state, limit } = args;

    const params: Record<string, unknown> = {
      limit: sanitizeLimit(limit),
      ...buildFilterParams({
        cfBundleShortVersionString,
        cfBundleVersion,
        platform,
        state
      })
    };

    return this.client.get<ListBuildUploadsResponse>(`/apps/${appId}/buildUploads`, params);
  }

  async getBuildUpload(args: {
    buildUploadId: string;
    include?: Array<'build' | 'assetFile'>;
    fields?: {
      buildUploads?: string[];
      builds?: string[];
      buildUploadFiles?: string[];
    };
  }): Promise<BuildUploadResponse> {
    validateRequired(args, ['buildUploadId']);
    const { buildUploadId, include, fields } = args;

    const params: Record<string, unknown> = {
      ...buildFieldParams(fields as Record<string, string[]> | undefined)
    };
    if (include?.length) {
      params.include = include.join(',');
    }

    return this.client.get<BuildUploadResponse>(`/buildUploads/${buildUploadId}`, params);
  }

  async createBuildUpload(args: {
    appId: string;
    cfBundleShortVersionString: string;
    cfBundleVersion: string;
    platform: AscPlatform;
  }): Promise<BuildUploadResponse> {
    validateRequired(args, ['appId', 'cfBundleShortVersionString', 'cfBundleVersion', 'platform']);
    const { appId, cfBundleShortVersionString, cfBundleVersion, platform } = args;

    const body: CreateBuildUploadRequest = {
      data: {
        type: 'buildUploads',
        attributes: {
          cfBundleShortVersionString,
          cfBundleVersion,
          platform
        },
        relationships: {
          app: {
            data: { type: 'apps', id: appId }
          }
        }
      }
    };

    return this.client.post<BuildUploadResponse>('/buildUploads', body);
  }

  async createBuildUploadFile(args: {
    buildUploadId: string;
    assetType: BuildUploadFileAssetType;
    fileName: string;
    fileSize: number;
    uti: BuildUploadFileUti;
  }): Promise<BuildUploadFileResponse> {
    validateRequired(args, ['buildUploadId', 'assetType', 'fileName', 'fileSize', 'uti']);
    const { buildUploadId, assetType, fileName, fileSize, uti } = args;

    const body: CreateBuildUploadFileRequest = {
      data: {
        type: 'buildUploadFiles',
        attributes: {
          assetType,
          fileName,
          fileSize,
          uti
        },
        relationships: {
          buildUpload: {
            data: { type: 'buildUploads', id: buildUploadId }
          }
        }
      }
    };

    return this.client.post<BuildUploadFileResponse>('/buildUploadFiles', body);
  }

  // ==========================================================================
  // Webhooks CRUD & Testing (ASC API 4.0+)
  // ==========================================================================

  async listWebhooks(args: {
    appId: string;
    fields?: string[];
    limit?: number;
  }): Promise<ListWebhooksResponse> {
    validateRequired(args, ['appId']);
    const { appId, fields, limit } = args;

    const params: Record<string, unknown> = {
      limit: sanitizeLimit(limit),
      ...buildFieldParams(fields?.length ? { webhooks: fields } : undefined)
    };

    return this.client.get<ListWebhooksResponse>(`/apps/${appId}/webhooks`, params);
  }

  async createWebhook(args: {
    appId: string;
    name: string;
    url: string;
    secret: string;
    enabled: boolean;
    eventTypes: WebhookEventType[];
  }): Promise<WebhookResponse> {
    validateRequired(args, ['appId', 'name', 'url', 'secret']);
    const { appId, name, url, secret, enabled, eventTypes } = args;

    const body: CreateWebhookRequest = {
      data: {
        type: 'webhooks',
        attributes: {
          enabled,
          eventTypes,
          name,
          secret,
          url
        },
        relationships: {
          app: {
            data: { type: 'apps', id: appId }
          }
        }
      }
    };

    return this.client.post<WebhookResponse>('/webhooks', body);
  }

  async updateWebhook(args: {
    webhookId: string;
    name?: string;
    url?: string;
    secret?: string;
    enabled?: boolean;
    eventTypes?: WebhookEventType[];
  }): Promise<WebhookResponse> {
    validateRequired(args, ['webhookId']);
    const { webhookId, name, url, secret, enabled, eventTypes } = args;

    const body: UpdateWebhookRequest = {
      data: {
        type: 'webhooks',
        id: webhookId,
        attributes: assignDefined({ name, url, secret, enabled, eventTypes })
      }
    };

    return this.client.patch<WebhookResponse>(`/webhooks/${webhookId}`, body);
  }

  async deleteWebhook(args: {
    webhookId: string;
  }): Promise<{ success: boolean; message: string }> {
    validateRequired(args, ['webhookId']);
    await this.client.delete(`/webhooks/${args.webhookId}`);

    return {
      success: true,
      message: 'Webhook deleted successfully'
    };
  }

  async testWebhook(args: {
    webhookId: string;
  }): Promise<WebhookPingResponse> {
    validateRequired(args, ['webhookId']);

    const body: CreateWebhookPingRequest = {
      data: {
        type: 'webhookPings',
        relationships: {
          webhook: {
            data: { type: 'webhooks', id: args.webhookId }
          }
        }
      }
    };

    return this.client.post<WebhookPingResponse>('/webhookPings', body);
  }

  async listWebhookDeliveries(args: {
    webhookId: string;
    deliveryState?: WebhookDeliveryState;
    createdDateGreaterThanOrEqualTo?: string;
    limit?: number;
  }): Promise<ListWebhookDeliveriesResponse> {
    validateRequired(args, ['webhookId']);
    const { webhookId, deliveryState, createdDateGreaterThanOrEqualTo, limit } = args;

    const params: Record<string, unknown> = {
      limit: sanitizeLimit(limit),
      ...buildFilterParams({
        deliveryState,
        createdDateGreaterThanOrEqualTo
      })
    };

    return this.client.get<ListWebhookDeliveriesResponse>(`/webhooks/${webhookId}/deliveries`, params);
  }

  // ==========================================================================
  // Customer Review Summarizations (ASC API 4.0+)
  // ==========================================================================

  async getCustomerReviewSummarizations(args: {
    appId: string;
    platform: AscPlatform;
    territory?: string | string[];
    include?: Array<'territory'>;
    fields?: {
      customerReviewSummarizations?: string[];
      territories?: string[];
    };
    limit?: number;
  }): Promise<ListCustomerReviewSummarizationsResponse> {
    validateRequired(args, ['appId', 'platform']);
    const { appId, platform, territory, include, fields, limit } = args;

    const params: Record<string, unknown> = {
      limit: sanitizeLimit(limit),
      ...buildFilterParams({ platform, territory }),
      ...buildFieldParams(fields as Record<string, string[]> | undefined)
    };

    if (include?.length) {
      params.include = include.join(',');
    }

    return this.client.get<ListCustomerReviewSummarizationsResponse>(
      `/apps/${appId}/customerReviewSummarizations`,
      params
    );
  }

  // ==========================================================================
  // App Performance Overviews (ASC API 4.5+)
  // ==========================================================================

  async getAppPerformanceOverview(args: {
    appId: string;
    deviceType?: string[];
  }): Promise<AppPerformanceOverviewResponse> {
    validateRequired(args, ['appId']);
    const { appId, deviceType } = args;

    const params: Record<string, unknown> = {
      ...buildFilterParams({ deviceType })
    };

    return this.client.get<AppPerformanceOverviewResponse>(
      `/apps/${appId}/performanceOverviews`,
      params
    );
  }

  // ==========================================================================
  // Accessibility Declarations (ASC API 4.0+)
  // ==========================================================================

  async listAccessibilityDeclarations(args: {
    appId: string;
    deviceFamily?: AccessibilityDeviceFamily;
    state?: AccessibilityDeclarationState;
    fields?: string[];
    limit?: number;
  }): Promise<ListAccessibilityDeclarationsResponse> {
    validateRequired(args, ['appId']);
    const { appId, deviceFamily, state, fields, limit } = args;

    const params: Record<string, unknown> = {
      limit: sanitizeLimit(limit),
      ...buildFilterParams({ deviceFamily, state }),
      ...buildFieldParams(fields?.length ? { accessibilityDeclarations: fields } : undefined)
    };

    return this.client.get<ListAccessibilityDeclarationsResponse>(
      `/apps/${appId}/accessibilityDeclarations`,
      params
    );
  }

  async getAccessibilityDeclaration(args: {
    accessibilityDeclarationId: string;
    fields?: string[];
  }): Promise<AccessibilityDeclarationResponse> {
    validateRequired(args, ['accessibilityDeclarationId']);
    const { accessibilityDeclarationId, fields } = args;

    const params: Record<string, unknown> = {
      ...buildFieldParams(fields?.length ? { accessibilityDeclarations: fields } : undefined)
    };

    return this.client.get<AccessibilityDeclarationResponse>(
      `/accessibilityDeclarations/${accessibilityDeclarationId}`,
      params
    );
  }

  async createAccessibilityDeclaration(args: {
    appId: string;
    deviceFamily: AccessibilityDeviceFamily;
    supportsAudioDescriptions?: boolean;
    supportsCaptions?: boolean;
    supportsDarkInterface?: boolean;
    supportsDifferentiateWithoutColorAlone?: boolean;
    supportsLargerText?: boolean;
    supportsReducedMotion?: boolean;
    supportsSufficientContrast?: boolean;
    supportsVoiceControl?: boolean;
    supportsVoiceover?: boolean;
  }): Promise<AccessibilityDeclarationResponse> {
    validateRequired(args, ['appId', 'deviceFamily']);
    const { appId, deviceFamily, ...capabilities } = args;

    const body: CreateAccessibilityDeclarationRequest = {
      data: {
        type: 'accessibilityDeclarations',
        attributes: {
          deviceFamily,
          ...assignDefined(capabilities)
        },
        relationships: {
          app: {
            data: { type: 'apps', id: appId }
          }
        }
      }
    };

    return this.client.post<AccessibilityDeclarationResponse>('/accessibilityDeclarations', body);
  }

  async updateAccessibilityDeclaration(args: {
    accessibilityDeclarationId: string;
    publish?: boolean;
    supportsAudioDescriptions?: boolean;
    supportsCaptions?: boolean;
    supportsDarkInterface?: boolean;
    supportsDifferentiateWithoutColorAlone?: boolean;
    supportsLargerText?: boolean;
    supportsReducedMotion?: boolean;
    supportsSufficientContrast?: boolean;
    supportsVoiceControl?: boolean;
    supportsVoiceover?: boolean;
  }): Promise<AccessibilityDeclarationResponse> {
    validateRequired(args, ['accessibilityDeclarationId']);
    const { accessibilityDeclarationId, ...attributes } = args;

    const body: UpdateAccessibilityDeclarationRequest = {
      data: {
        type: 'accessibilityDeclarations',
        id: accessibilityDeclarationId,
        attributes: assignDefined(attributes)
      }
    };

    return this.client.patch<AccessibilityDeclarationResponse>(
      `/accessibilityDeclarations/${accessibilityDeclarationId}`,
      body
    );
  }

  async deleteAccessibilityDeclaration(args: {
    accessibilityDeclarationId: string;
  }): Promise<{ success: boolean; message: string }> {
    validateRequired(args, ['accessibilityDeclarationId']);
    await this.client.delete(`/accessibilityDeclarations/${args.accessibilityDeclarationId}`);

    return {
      success: true,
      message: 'Accessibility declaration deleted successfully'
    };
  }

  // ==========================================================================
  // App Tags (ASC API 4.0+)
  // ==========================================================================

  async listAppTags(args: {
    appId: string;
    visibleInAppStore?: boolean;
    sort?: string;
    fields?: string[];
    limit?: number;
  }): Promise<ListAppTagsResponse> {
    validateRequired(args, ['appId']);
    const { appId, visibleInAppStore, sort, fields, limit } = args;

    const params: Record<string, unknown> = {
      limit: sanitizeLimit(limit),
      ...buildFilterParams({ visibleInAppStore }),
      ...buildFieldParams(fields?.length ? { appTags: fields } : undefined)
    };

    if (sort) {
      params.sort = sort;
    }

    return this.client.get<ListAppTagsResponse>(`/apps/${appId}/appTags`, params);
  }

  async updateAppTag(args: {
    appTagId: string;
    visibleInAppStore: boolean;
  }): Promise<AppTagResponse> {
    validateRequired(args, ['appTagId']);
    const { appTagId, visibleInAppStore } = args;

    const body: UpdateAppTagRequest = {
      data: {
        type: 'appTags',
        id: appTagId,
        attributes: {
          visibleInAppStore
        }
      }
    };

    return this.client.patch<AppTagResponse>(`/appTags/${appTagId}`, body);
  }
}
