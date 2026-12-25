export interface AppStoreConnectConfig {
  keyId: string;
  issuerId: string;
  privateKey?: string;
  privateKeyPath?: string;
  vendorNumber?: string; // Optional vendor number for sales and finance reports
  enableXcodeTools?: boolean; // Enable macOS-only Xcode tools (true in stdio, false in Workers)
}

export interface BaseApiResponse<T> {
  data: T;
  links?: {
    self?: string;
    first?: string;
    next?: string;
    prev?: string;
  };
  meta?: {
    paging?: {
      total: number;
      limit: number;
    };
  };
}

export interface ApiError {
  id: string;
  status: string;
  code: string;
  title: string;
  detail: string;
  source?: {
    pointer?: string;
    parameter?: string;
  };
}

export interface ApiErrorResponse {
  errors: ApiError[];
}

export interface JsonApiResourceIdentifier<TType extends string = string> {
  type: TType;
  id: string;
}

export interface JsonApiRelationship<TType extends string = string> {
  data?: JsonApiResourceIdentifier<TType> | JsonApiResourceIdentifier<TType>[] | null;
  links?: {
    self?: string;
    related?: string;
  };
}

export interface JsonApiResource<
  TType extends string = string,
  TAttributes = Record<string, unknown>,
  TRelationships = Record<string, JsonApiRelationship>
> {
  type: TType;
  id: string;
  attributes?: TAttributes;
  relationships?: TRelationships;
  links?: {
    self?: string;
  };
}

export interface JsonApiSingleResponse<T, TIncluded = unknown> extends BaseApiResponse<T> {
  included?: TIncluded[];
}

export interface JsonApiListResponse<T, TIncluded = unknown> extends BaseApiResponse<T[]> {
  included?: TIncluded[];
}
