// App Store Version Localization Types

export const APP_STORE_PLATFORMS = ['IOS', 'MAC_OS', 'TV_OS', 'VISION_OS'] as const;
export type AppStorePlatform = (typeof APP_STORE_PLATFORMS)[number];

export const APP_VERSION_STATES = [
  'ACCEPTED',
  'DEVELOPER_REJECTED',
  'IN_REVIEW',
  'INVALID_BINARY',
  'METADATA_REJECTED',
  'PENDING_APPLE_RELEASE',
  'PENDING_DEVELOPER_RELEASE',
  'PREPARE_FOR_SUBMISSION',
  'PROCESSING_FOR_DISTRIBUTION',
  'READY_FOR_DISTRIBUTION',
  'READY_FOR_REVIEW',
  'REJECTED',
  'REPLACED_WITH_NEW_VERSION',
  'WAITING_FOR_EXPORT_COMPLIANCE',
  'WAITING_FOR_REVIEW',
] as const;
export type AppVersionState = (typeof APP_VERSION_STATES)[number];

export const APP_VERSION_RELEASE_TYPES = ['MANUAL', 'AFTER_APPROVAL', 'SCHEDULED'] as const;
export type AppVersionReleaseType = (typeof APP_VERSION_RELEASE_TYPES)[number];

export interface AppStoreVersionLocalization {
  id: string;
  type: 'appStoreVersionLocalizations';
  attributes: {
    description?: string;
    keywords?: string;
    locale: string;
    marketingUrl?: string;
    promotionalText?: string;
    supportUrl?: string;
    whatsNew?: string;
  };
  relationships?: {
    appStoreVersion?: {
      data: {
        type: 'appStoreVersions';
        id: string;
      };
    };
  };
}

export interface ListAppStoreVersionLocalizationsResponse {
  data: AppStoreVersionLocalization[];
  links?: {
    self: string;
    next?: string;
  };
  meta?: {
    paging: {
      total: number;
      limit: number;
    };
  };
}

export interface AppStoreVersionLocalizationResponse {
  data: AppStoreVersionLocalization;
  included?: any[];
  links?: {
    self: string;
  };
}

export interface AppStoreVersionLocalizationUpdateRequest {
  data: {
    type: 'appStoreVersionLocalizations';
    id: string;
    attributes: {
      description?: string;
      keywords?: string;
      marketingUrl?: string;
      promotionalText?: string;
      supportUrl?: string;
      whatsNew?: string;
    };
  };
}

export const APP_STORE_VERSION_LOCALIZATION_FIELDS = [
  'description',
  'keywords',
  'marketingUrl',
  'promotionalText',
  'supportUrl',
  'whatsNew',
] as const;

export type AppStoreVersionLocalizationField = (typeof APP_STORE_VERSION_LOCALIZATION_FIELDS)[number];

export interface AppStoreVersion {
  id: string;
  type: 'appStoreVersions';
  attributes: {
    platform: AppStorePlatform | string;
    versionString?: string;
    appVersionState?: AppVersionState | string;
    /** @deprecated Use appVersionState */
    appStoreState?: string;
    copyright?: string;
    releaseType?: AppVersionReleaseType | string;
    earliestReleaseDate?: string;
    downloadable?: boolean;
    createdDate?: string;
    reviewType?: string;
    usesIdfa?: boolean;
  };
  relationships?: {
    app?: {
      data: {
        type: 'apps';
        id: string;
      };
    };
    appStoreVersionLocalizations?: {
      data: Array<{
        type: 'appStoreVersionLocalizations';
        id: string;
      }>;
    };
  };
}

export interface ListAppStoreVersionsResponse {
  data: AppStoreVersion[];
  links?: {
    self: string;
    next?: string;
  };
  meta?: {
    paging: {
      total: number;
      limit: number;
    };
  };
}

export interface AppStoreVersionCreateRequest {
  data: {
    type: 'appStoreVersions';
    attributes: {
      platform: AppStorePlatform;
      versionString: string;
      copyright?: string;
      releaseType?: AppVersionReleaseType;
      earliestReleaseDate?: string; // ISO 8601 date string
    };
    relationships: {
      app: {
        data: {
          type: 'apps';
          id: string;
        };
      };
      build?: {
        data: {
          type: 'builds';
          id: string;
        };
      };
    };
  };
}

export interface AppStoreVersionResponse {
  data: AppStoreVersion;
  included?: any[];
  links?: {
    self: string;
  };
}
