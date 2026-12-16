import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { ApiError, createApiClient, resolveApiBaseUrl } from './api-client';

function clientWith(adapter: AxiosAdapter, onUnauthorized = jest.fn()) {
  const client = createApiClient({ baseURL: 'http://x/api', onUnauthorized });
  client.defaults.adapter = adapter;
  return { client, onUnauthorized };
}

const failing =
  (status: number, data: unknown): AxiosAdapter =>
  async (config) => {
    const response = {
      status,
      data,
      statusText: '',
      headers: {},
      config: config as InternalAxiosRequestConfig,
    };
    throw new AxiosError(
      `Request failed with status code ${status}`,
      'ERR_BAD_REQUEST',
      config as InternalAxiosRequestConfig,
      null,
      response,
    );
  };

describe('resolveApiBaseUrl', () => {
  it('prefers env, else same host on port 4000', () => {
    expect(resolveApiBaseUrl('https://api.test/api')).toBe('https://api.test/api');
    expect(resolveApiBaseUrl(undefined, { protocol: 'http:', hostname: '127.0.0.1' })).toBe(
      'http://127.0.0.1:4000/api',
    );
  });
  it('falls back to localhost on the server', () => {
    expect(resolveApiBaseUrl(undefined, undefined)).toBe('http://localhost:4000/api');
  });
});

describe('createApiClient', () => {
  it('calls onUnauthorized once on 401 from /requests', async () => {
    const { client, onUnauthorized } = clientWith(
      failing(401, { statusCode: 401, message: 'Unauthorized' }),
    );
    await expect(client.get('/requests')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it.each(['/auth/me', '/auth/login'])(
    'does not call onUnauthorized on 401 from %s',
    async (url) => {
      const { client, onUnauthorized } = clientWith(
        failing(401, { statusCode: 401, message: 'Invalid email or password' }),
      );
      await expect(client.post(url)).rejects.toMatchObject({ status: 401 });
      expect(onUnauthorized).not.toHaveBeenCalled();
    },
  );

  it('maps error body to ApiError with status, message and errors', async () => {
    const body = {
      statusCode: 400,
      message: 'Validation failed',
      errors: [{ path: 'amount', message: 'Enter an amount like 1250.50' }],
    };
    const { client } = clientWith(failing(400, body));
    await expect(client.post('/requests')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Validation failed',
      errors: body.errors,
    });
  });

  it('maps network failure to status 0 with a readable message', async () => {
    const { client } = clientWith(async (config) => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config as InternalAxiosRequestConfig);
    });
    await expect(client.get('/requests')).rejects.toMatchObject({
      status: 0,
      message: "Can't reach the server. Is the API running?",
    });
  });
});
