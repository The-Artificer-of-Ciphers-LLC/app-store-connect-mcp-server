import { AuthService } from './auth.js';
import { ApiError, ApiErrorResponse, AppStoreConnectConfig } from '../types/index.js';

export class AppStoreApiError extends Error {
  readonly status: number;
  readonly errors: ApiError[];
  readonly detail?: string;

  constructor(status: number, message: string, errors: ApiError[] = [], detail?: string) {
    super(message);
    this.name = 'AppStoreApiError';
    this.status = status;
    this.errors = errors;
    this.detail = detail;
  }
}

export interface DownloadResult {
  data: any;
  contentType: string;
  size: string;
}

const BASE_URL = 'https://api.appstoreconnect.apple.com/v1';

function appendParam(searchParams: URLSearchParams, key: string, value: unknown): void {
  if (value === undefined || value === null) {
    return;
  }
  if (Array.isArray(value)) {
    if (value.length > 0) {
      searchParams.append(key, value.map(String).join(','));
    }
    return;
  }
  if (typeof value === 'object') {
    for (const [nestedKey, nestedValue] of Object.entries(value as Record<string, unknown>)) {
      appendParam(searchParams, `${key}[${nestedKey}]`, nestedValue);
    }
    return;
  }
  searchParams.append(key, String(value));
}

function buildUrl(pathOrUrl: string, params?: Record<string, unknown>): string {
  const isAbsolute = /^https?:\/\//i.test(pathOrUrl);
  const normalizedPath = isAbsolute
    ? pathOrUrl
    : `${BASE_URL}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;

  const url = new URL(normalizedPath);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      appendParam(url.searchParams, key, value);
    }
  }
  return url.toString();
}

async function parseApiError(response: Response): Promise<AppStoreApiError> {
  let errors: ApiError[] = [];
  let detail: string | undefined;
  let message = `App Store Connect API error (${response.status} ${response.statusText})`;

  try {
    const bodyText = await response.text();
    if (bodyText) {
      const parsed = JSON.parse(bodyText) as Partial<ApiErrorResponse>;
      if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
        errors = parsed.errors;
        const first = errors[0];
        detail = first.detail || first.title;
        if (detail) {
          message = `${detail} (${first.code || response.status})`;
        }
      } else {
        detail = bodyText;
        message = `${message}: ${bodyText}`;
      }
    }
  } catch {
    // Non-JSON error body; keep status message
  }

  return new AppStoreApiError(response.status, message, errors, detail);
}

export class AppStoreConnectClient {
  private authService: AuthService;

  constructor(config: AppStoreConnectConfig) {
    this.authService = new AuthService(config);
    this.authService.validateConfig();
  }

  async request<T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    url: string,
    data?: unknown,
    params?: Record<string, unknown>
  ): Promise<T> {
    const token = await this.authService.generateToken();
    const targetUrl = buildUrl(url, params);

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    };

    const init: RequestInit = {
      method,
      headers
    };

    if (data !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(data);
    }

    const response = await fetch(targetUrl, init);
    if (!response.ok) {
      throw await parseApiError(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    if (!text) {
      return undefined as T;
    }

    return JSON.parse(text) as T;
  }

  async get<T = any>(url: string, params?: Record<string, unknown>): Promise<T> {
    return this.request<T>('GET', url, undefined, params);
  }

  async post<T = any>(url: string, data?: unknown): Promise<T> {
    return this.request<T>('POST', url, data);
  }

  async put<T = any>(url: string, data?: unknown): Promise<T> {
    return this.request<T>('PUT', url, data);
  }

  async delete<T = any>(url: string, data?: unknown): Promise<T> {
    return this.request<T>('DELETE', url, data);
  }

  async patch<T = any>(url: string, data?: unknown): Promise<T> {
    return this.request<T>('PATCH', url, data);
  }

  async downloadFromUrl(url: string): Promise<DownloadResult> {
    const token = await this.authService.generateToken();
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const contentLengthHeader = response.headers.get('content-length');

    let data: any;
    let byteLength: number;

    if (contentType.includes('application/json')) {
      const text = await response.text();
      byteLength = new TextEncoder().encode(text).byteLength;
      data = text ? JSON.parse(text) : null;
    } else if (contentType.startsWith('text/')) {
      const text = await response.text();
      byteLength = new TextEncoder().encode(text).byteLength;
      data = text;
    } else {
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      byteLength = bytes.byteLength;
      data = bytes;
    }

    return {
      data,
      contentType,
      size: contentLengthHeader ?? String(byteLength)
    };
  }

  async downloadReport(url: string, params?: Record<string, unknown>): Promise<string> {
    const token = await this.authService.generateToken();
    const targetUrl = buildUrl(url, params);

    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/a-gzip'
      }
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    // Check gzip magic bytes (0x1f 0x8b) so both gzipped and plain-text responses work
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const decompressedStream = new Blob([bytes])
        .stream()
        .pipeThrough(new DecompressionStream('gzip'));
      return await new Response(decompressedStream).text();
    }

    return new TextDecoder().decode(bytes);
  }
}
