export interface App {
  id: string;
  type: string;
  attributes: {
    name: string;
    bundleId: string;
    sku: string;
    primaryLocale: string;
    isOrEverWasMadeForKids?: boolean;
    subscriptionStatusUrl?: string;
    subscriptionStatusUrlVersion?: string;
    subscriptionStatusUrlForSandbox?: string;
    subscriptionStatusUrlVersionForSandbox?: string;
    contentRightsDeclaration?: string;
  };
}

export interface ListAppsResponse {
  data: App[];
}

export interface AppInfoResponse {
  data: App;
  included?: any[];
}

export const APP_INCLUDE_OPTIONS = [
  'appClips',
  'appCustomProductPages',
  'appEncryptionDeclarations',
  'appEvents',
  'appInfos',
  'appStoreIcon',
  'appStoreVersionExperimentsV2',
  'appStoreVersions',
  'betaAppLocalizations',
  'betaAppReviewDetail',
  'betaGroups',
  'betaLicenseAgreement',
  'builds',
  'ciProduct',
  'endUserLicenseAgreement',
  'gameCenterDetail',
  'gameCenterEnabledVersions',
  'inAppPurchases',
  'inAppPurchasesV2',
  'preReleaseVersions',
  'promotedPurchases',
  'retentionMessages',
  'reviewSubmissions',
  'subscriptionGracePeriod',
  'subscriptionGroups',
  'androidToIosAppMappingDetails',
] as const;

export type AppIncludeOptions = (typeof APP_INCLUDE_OPTIONS)[number];
