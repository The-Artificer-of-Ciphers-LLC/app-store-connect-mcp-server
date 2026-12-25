export const ANALYTICS_REPORT_CATEGORIES = [
  'APP_STORE_ENGAGEMENT',
  'APP_STORE_COMMERCE',
  'APP_USAGE',
  'FRAMEWORKS_USAGE',
  'PERFORMANCE',
] as const;
export type AnalyticsReportCategory = (typeof ANALYTICS_REPORT_CATEGORIES)[number];

export const ANALYTICS_ACCESS_TYPES = ['ONGOING', 'ONE_TIME_SNAPSHOT'] as const;
export type AnalyticsAccessType = (typeof ANALYTICS_ACCESS_TYPES)[number];

export interface AnalyticsReportRequest {
  data: {
    type: 'analyticsReportRequests';
    attributes: {
      accessType: AnalyticsAccessType;
    };
    relationships: {
      app: {
        data: {
          id: string;
          type: 'apps';
        };
      };
    };
  };
}

export interface AnalyticsReportRequestResponse {
  data: {
    id: string;
    type: 'analyticsReportRequests';
    attributes: {
      accessType: AnalyticsAccessType;
      stoppedDueToInactivity: boolean;
    };
    relationships: {
      app: {
        data: {
          id: string;
          type: 'apps';
        };
      };
      reports: {
        data: Array<{
          id: string;
          type: 'analyticsReports';
        }>;
      };
    };
  };
}

export interface AnalyticsReport {
  id: string;
  type: 'analyticsReports';
  attributes: {
    category: AnalyticsReportCategory;
    name: string;
    instancesCount: number;
  };
}

export interface AnalyticsReportSegment {
  id: string;
  type: 'analyticsReportSegments';
  attributes: {
    checksum: string;
    sizeInBytes: number;
    url: string;
  };
}

export interface ListAnalyticsReportsResponse {
  data: AnalyticsReport[];
}

export interface ListAnalyticsReportSegmentsResponse {
  data: AnalyticsReportSegment[];
}

// Sales and Finance Reports Types
export const SALES_REPORT_TYPES = [
  'SALES',
  'PRE_ORDER',
  'NEWSSTAND',
  'SUBSCRIPTION',
  'SUBSCRIPTION_EVENT',
  'SUBSCRIBER',
  'INSTALLS',
  'FIRST_ANNUAL',
  'WIN_BACK_ELIGIBILITY',
] as const;
export type SalesReportType = (typeof SALES_REPORT_TYPES)[number];

export const SALES_REPORT_SUB_TYPES = [
  'SUMMARY',
  'DETAILED',
  'OPT_IN',
  'SUMMARY_INSTALL_TYPE',
  'SUMMARY_TERRITORY',
  'SUMMARY_CHANNEL',
] as const;
export type SalesReportSubType = (typeof SALES_REPORT_SUB_TYPES)[number];

export const SALES_REPORT_FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const;
export type SalesReportFrequency = (typeof SALES_REPORT_FREQUENCIES)[number];

export const FINANCE_REPORT_TYPES = ['FINANCIAL', 'FINANCE_DETAIL'] as const;
export type FinanceReportType = (typeof FINANCE_REPORT_TYPES)[number];

export interface SalesReportResponse {
  data: string; // Decompressed TSV data
}

export interface FinanceReportResponse {
  data: string; // Decompressed TSV data
}

export interface SalesReportFilters {
  reportDate: string;
  reportType: SalesReportType;
  reportSubType: SalesReportSubType;
  frequency: SalesReportFrequency;
  vendorNumber: string;
  version?: string;
}

export interface FinanceReportFilters {
  reportDate: string;
  regionCode: string;
  reportType: FinanceReportType;
  vendorNumber: string;
}
