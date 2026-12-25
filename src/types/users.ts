export const USER_ROLES = [
  'ADMIN',
  'FINANCE',
  'TECHNICAL',
  'SALES',
  'MARKETING',
  'DEVELOPER',
  'ACCOUNT_HOLDER',
  'READ_ONLY',
  'APP_MANAGER',
  /** @deprecated Deprecated in App Store Connect API 4.3 */
  'ACCESS_TO_REPORTS',
  'CUSTOMER_SUPPORT',
] as const;

/**
 * App Store Connect user role.
 * Note: `ACCESS_TO_REPORTS` is deprecated in App Store Connect API 4.3.
 */
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  id: string;
  type: string;
  attributes: {
    username: string;
    firstName: string;
    lastName: string;
    roles: UserRole[];
    allAppsVisible?: boolean;
    provisioningAllowed?: boolean;
  };
}

export interface ListUsersResponse {
  data: User[];
}

export interface UserFilters {
  username?: string;
  roles?: UserRole[];
  visibleApps?: string[];
}

export const USER_SORT_OPTIONS = [
  'username', '-username',
  'firstName', '-firstName',
  'lastName', '-lastName',
  'roles', '-roles',
] as const;
export type UserSortOptions = (typeof USER_SORT_OPTIONS)[number];

export const USER_INCLUDE_OPTIONS = ['visibleApps'] as const;
export type UserIncludeOptions = (typeof USER_INCLUDE_OPTIONS)[number];
