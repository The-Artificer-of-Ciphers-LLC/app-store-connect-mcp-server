export const DEVICE_PLATFORMS = ['IOS', 'MAC_OS'] as const;
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];

export const DEVICE_STATUSES = ['ENABLED', 'DISABLED'] as const;
export type DeviceStatus = (typeof DEVICE_STATUSES)[number];

export const DEVICE_CLASSES = [
  'APPLE_WATCH',
  'IPAD',
  'IPHONE',
  'IPOD',
  'APPLE_TV',
  'MAC',
  'APPLE_VISION_PRO',
] as const;
export type DeviceClass = (typeof DEVICE_CLASSES)[number];

export interface Device {
  id: string;
  type: string;
  attributes: {
    name: string;
    platform: DevicePlatform;
    udid: string;
    deviceClass: DeviceClass;
    status: DeviceStatus;
    model?: string;
    addedDate?: string;
  };
}

export interface ListDevicesResponse {
  data: Device[];
}

export interface DeviceFilters {
  name?: string;
  platform?: DevicePlatform;
  status?: DeviceStatus;
  udid?: string;
  deviceClass?: DeviceClass;
}

export const DEVICE_SORT_OPTIONS = [
  'name', '-name',
  'platform', '-platform',
  'status', '-status',
  'udid', '-udid',
  'deviceClass', '-deviceClass',
  'model', '-model',
  'addedDate', '-addedDate',
] as const;
export type DeviceSortOptions = (typeof DEVICE_SORT_OPTIONS)[number];

export const DEVICE_FIELD_OPTIONS = [
  'name',
  'platform',
  'udid',
  'deviceClass',
  'status',
  'model',
  'addedDate',
] as const;
export type DeviceFieldOptions = (typeof DEVICE_FIELD_OPTIONS)[number];
