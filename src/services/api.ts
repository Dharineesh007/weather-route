
export type DataMode = 'mock' | 'api';

function readEnv(key: string): string | undefined {
  const viteEnv = (import.meta as unknown as {
    env?: Record<string, string | undefined>;
  }).env;

  if (viteEnv && typeof viteEnv[key] === 'string') {
    return viteEnv[key];
  }

  if (
    typeof process !== 'undefined' &&
    process.env &&
    typeof process.env[key] === 'string'
  ) {
    return process.env[key];
  }

  return undefined;
}

const initialModeRaw = readEnv('VITE_DATA_MODE')?.trim().toLowerCase();

let activeDataMode: DataMode =
  initialModeRaw === 'api' ? 'api' : 'mock';

export function getDataMode(): DataMode {
  return activeDataMode;
}

export function setDataMode(mode: DataMode): void {
  activeDataMode = mode;
}

export function isApiMode(): boolean {
  return activeDataMode === 'api';
}

export function getApiBaseUrl(): string {
  const raw = readEnv('VITE_API_BASE_URL')?.trim();

  const base =
    raw && raw.length > 0
      ? raw
      : 'http://127.0.0.1:8000/api';

  return base.replace(/\/+$/, '');
}

export class ApiError extends Error {
  readonly status: number | null;

  readonly code:
    | 'NETWORK_UNAVAILABLE'
    | 'TIMEOUT'
    | 'HTTP_ERROR'
    | 'INVALID_RESPONSE';

  readonly details?: unknown;

  constructor(
    message: string,
    options: {
      status?: number | null;
      code:
        | 'NETWORK_UNAVAILABLE'
        | 'TIMEOUT'
        | 'HTTP_ERROR'
        | 'INVALID_RESPONSE';
      details?: unknown;
    }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? null;
    this.code = options.code;
    this.details = options.details;
  }
}

function extractDrfErrorMessage(
  payload: unknown,
  status: number
): string {
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;

    if (typeof obj.detail === 'string' && obj.detail.trim()) {
      return obj.detail;
    }

    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message;
    }

    if (
      Array.isArray(obj.non_field_errors) &&
      obj.non_field_errors.length > 0
    ) {
      return String(obj.non_field_errors[0]);
    }

    for (const [field, val] of Object.entries(obj)) {
      if (Array.isArray(val) && val.length > 0) {
        return `${field}: ${String(val[0])}`;
      }

      if (typeof val === 'string' && val.trim()) {
        return `${field}: ${val}`;
      }
    }
  }

  return `Backend request failed with HTTP ${status}.`;
}

export interface ApiRequestOptions
  extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  // Increased default timeout from 8 seconds to 120 seconds.
  const {
    body,
    timeoutMs = 120000,
    headers,
    ...rest
  } = options;

  const baseUrl = getApiBaseUrl();

  const normalizedPath = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`;

  const url = `${baseUrl}${normalizedPath}`;

  const controller = new AbortController();

  const timer = globalThis.setTimeout(
    () => controller.abort(),
    timeoutMs
  );

  try {
    const response = await fetch(url, {
      ...rest,
      signal: controller.signal,

      headers: {
        Accept: 'application/json',

        ...(body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),

        ...(headers ?? {}),
      },

      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });

    const contentType =
      response.headers.get('content-type') ?? '';

    const isJson =
      contentType.includes('application/json');

    let parsedBody: unknown = null;

    if (isJson) {
      try {
        parsedBody = await response.json();
      } catch {
        throw new ApiError(
          'Backend returned malformed JSON response.',
          {
            status: response.status,
            code: 'INVALID_RESPONSE',
          }
        );
      }
    }

    if (!response.ok) {
      throw new ApiError(
        extractDrfErrorMessage(
          parsedBody,
          response.status
        ),
        {
          status: response.status,
          code: 'HTTP_ERROR',
          details: parsedBody,
        }
      );
    }

    if (!isJson) {
      throw new ApiError(
        'Expected JSON response from WeatherRoute backend.',
        {
          status: response.status,
          code: 'INVALID_RESPONSE',
        }
      );
    }

    return parsedBody as T;

  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }

    if (
      err instanceof DOMException &&
      err.name === 'AbortError'
    ) {
      throw new ApiError(
        `WeatherRoute request exceeded ${timeoutMs / 1000} seconds (${baseUrl}).`,
        {
          code: 'TIMEOUT',
        }
      );
    }

    throw new ApiError(
      `Unable to reach WeatherRoute backend at ${baseUrl}.`,
      {
        code: 'NETWORK_UNAVAILABLE',
        details: err,
      }
    );

  } finally {
    globalThis.clearTimeout(timer);
  }
}
