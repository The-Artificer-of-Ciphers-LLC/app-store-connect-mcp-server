export type ScreenshotDisplayType =
  | 'APP_IPHONE_67'
  | 'APP_IPHONE_65'
  | 'APP_IPHONE_61'
  | 'APP_IPHONE_58'
  | 'APP_IPHONE_55'
  | 'APP_IPHONE_47'
  | 'APP_IPHONE_40'
  | 'APP_IPHONE_35'
  | 'APP_IPAD_PRO_3GEN_129'
  | 'APP_IPAD_PRO_3GEN_11'
  | 'APP_IPAD_PRO_129'
  | 'APP_IPAD_PRO_11'
  | 'APP_IPAD_105'
  | 'APP_IPAD_97'
  | 'APP_DESKTOP'
  | 'APP_APPLE_TV'
  | 'APP_APPLE_VISION_PRO'
  | 'APP_WATCH_ULTRA'
  | 'APP_WATCH_SERIES_10'
  | 'APP_WATCH_SERIES_7'
  | 'APP_WATCH_SERIES_4'
  | 'APP_WATCH_SERIES_3'
  | 'IMESSAGE_APP_IPHONE_67'
  | 'IMESSAGE_APP_IPHONE_65'
  | 'IMESSAGE_APP_IPHONE_61'
  | 'IMESSAGE_APP_IPHONE_58'
  | 'IMESSAGE_APP_IPHONE_55'
  | 'IMESSAGE_APP_IPHONE_47'
  | 'IMESSAGE_APP_IPHONE_40'
  | 'IMESSAGE_APP_IPAD_PRO_3GEN_129'
  | 'IMESSAGE_APP_IPAD_PRO_3GEN_11'
  | 'IMESSAGE_APP_IPAD_PRO_129'
  | 'IMESSAGE_APP_IPAD_105'
  | 'IMESSAGE_APP_IPAD_97';

export interface ScreenshotSet {
  id: string;
  type: string;
  attributes: {
    screenshotDisplayType: ScreenshotDisplayType;
    deviceType: string;
  };
}

export interface ListScreenshotSetsResponse {
  data: ScreenshotSet[];
}

export const SCREENSHOT_DIMENSIONS: Record<ScreenshotDisplayType, { width: number; height: number }> = {
  APP_IPHONE_67: { width: 1290, height: 2796 },
  APP_IPHONE_65: { width: 1284, height: 2778 },
  APP_IPHONE_61: { width: 1179, height: 2556 },
  APP_IPHONE_58: { width: 1170, height: 2532 },
  APP_IPHONE_55: { width: 1242, height: 2208 },
  APP_IPHONE_47: { width: 750, height: 1334 },
  APP_IPHONE_40: { width: 640, height: 1136 },
  APP_IPHONE_35: { width: 640, height: 960 },
  APP_IPAD_PRO_3GEN_129: { width: 2048, height: 2732 },
  APP_IPAD_PRO_3GEN_11: { width: 1668, height: 2388 },
  APP_IPAD_PRO_129: { width: 2048, height: 2732 },
  APP_IPAD_PRO_11: { width: 1668, height: 2388 },
  APP_IPAD_105: { width: 1668, height: 2224 },
  APP_IPAD_97: { width: 1536, height: 2048 },
  APP_DESKTOP: { width: 2880, height: 1800 },
  APP_APPLE_TV: { width: 1920, height: 1080 },
  APP_APPLE_VISION_PRO: { width: 3840, height: 2160 },
  APP_WATCH_ULTRA: { width: 410, height: 502 },
  APP_WATCH_SERIES_10: { width: 416, height: 496 },
  APP_WATCH_SERIES_7: { width: 396, height: 484 },
  APP_WATCH_SERIES_4: { width: 368, height: 448 },
  APP_WATCH_SERIES_3: { width: 312, height: 390 },
  IMESSAGE_APP_IPHONE_67: { width: 1290, height: 2796 },
  IMESSAGE_APP_IPHONE_65: { width: 1284, height: 2778 },
  IMESSAGE_APP_IPHONE_61: { width: 1179, height: 2556 },
  IMESSAGE_APP_IPHONE_58: { width: 1170, height: 2532 },
  IMESSAGE_APP_IPHONE_55: { width: 1242, height: 2208 },
  IMESSAGE_APP_IPHONE_47: { width: 750, height: 1334 },
  IMESSAGE_APP_IPHONE_40: { width: 640, height: 1136 },
  IMESSAGE_APP_IPAD_PRO_3GEN_129: { width: 2048, height: 2732 },
  IMESSAGE_APP_IPAD_PRO_3GEN_11: { width: 1668, height: 2388 },
  IMESSAGE_APP_IPAD_PRO_129: { width: 2048, height: 2732 },
  IMESSAGE_APP_IPAD_105: { width: 1668, height: 2224 },
  IMESSAGE_APP_IPAD_97: { width: 1536, height: 2048 },
};
