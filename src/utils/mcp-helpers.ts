import type { CallToolResult } from '@modelcontextprotocol/server';
import { AppStoreApiError } from '../services/appstore-client.js';

export function textResult(data: unknown): CallToolResult {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  return {
    content: [{ type: 'text', text }]
  };
}

export function errorResult(err: unknown): CallToolResult {
  if (err instanceof AppStoreApiError) {
    const detail = err.errors.length > 0
      ? err.errors.map(e => `${e.title || e.code}: ${e.detail}`).join('; ')
      : err.detail || err.message;
    return {
      content: [{ type: 'text', text: `App Store Connect API Error (${err.status}): ${detail}` }],
      isError: true
    };
  }

  const message = err instanceof Error ? err.message : String(err);
  return {
    content: [{ type: 'text', text: `Error: ${message}` }],
    isError: true
  };
}

function isCallToolResultShape(value: unknown): value is CallToolResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'content' in value &&
    Array.isArray((value as CallToolResult).content)
  );
}

export function wrapToolHandler<TArgs>(
  fn: (args: TArgs) => Promise<unknown>
): (args: TArgs) => Promise<CallToolResult> {
  return async (args: TArgs): Promise<CallToolResult> => {
    try {
      const result = await fn(args);
      return isCallToolResultShape(result) ? result : textResult(result);
    } catch (err) {
      return errorResult(err);
    }
  };
}
