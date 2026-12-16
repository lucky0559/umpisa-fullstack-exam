import axios, { type AxiosInstance } from 'axios';
import type { ApiErrorBody } from '@pirma/shared';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: ApiErrorBody['errors'],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Env override, else the page's own host on port 4000 (so localhost and 127.0.0.1 both work). */
export function resolveApiBaseUrl(
  envUrl: string | undefined,
  loc: { protocol: string; hostname: string } | undefined = typeof window === 'undefined'
    ? undefined
    : window.location,
): string {
  if (envUrl) return envUrl;
  return loc ? `${loc.protocol}//${loc.hostname}:4000/api` : 'http://localhost:4000/api';
}

const AUTH_PROBES = /\/auth\/(me|login)$/;

export function createApiClient(opts: {
  baseURL: string;
  onUnauthorized: () => void;
}): AxiosInstance {
  const client = axios.create({ baseURL: opts.baseURL, withCredentials: true });

  client.interceptors.response.use(
    (res) => res,
    (error: unknown) => {
      if (!axios.isAxiosError(error)) return Promise.reject(error);
      if (!error.response) {
        return Promise.reject(new ApiError("Can't reach the server. Is the API running?", 0));
      }
      const { status, data } = error.response;
      if (status === 401 && !AUTH_PROBES.test(error.config?.url ?? '')) opts.onUnauthorized();
      const body = data as Partial<ApiErrorBody> | undefined;
      return Promise.reject(new ApiError(body?.message ?? error.message, status, body?.errors));
    },
  );
  return client;
}
