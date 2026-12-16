import { loadEnv } from './env';

const base = { DATABASE_URL: 'postgresql://x' };

describe('loadEnv', () => {
  it('throws naming DATABASE_URL when missing', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
  });

  it('requires JWT_SECRET in production', () => {
    expect(() => loadEnv({ ...base, NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });

  it('defaults JWT_SECRET outside production', () => {
    expect(loadEnv(base).JWT_SECRET).toBeTruthy();
  });

  it('splits WEB_ORIGINS and defaults to localhost + 127.0.0.1', () => {
    expect(loadEnv(base).WEB_ORIGINS).toEqual(['http://localhost:3000', 'http://127.0.0.1:3000']);
    expect(loadEnv({ ...base, WEB_ORIGINS: 'https://a.test, https://b.test' }).WEB_ORIGINS).toEqual(
      ['https://a.test', 'https://b.test'],
    );
  });

  it('applies numeric and boolean defaults', () => {
    const env = loadEnv(base);
    expect(env.PORT).toBe(4000);
    expect(env.JWT_EXPIRES_HOURS).toBe(8);
    expect(env.COOKIE_SECURE).toBe(false);
    expect(env.VAPID_PUBLIC_KEY).toBeUndefined();
  });

  it('treats empty VAPID values as missing', () => {
    expect(
      loadEnv({ ...base, VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: '' }).VAPID_PUBLIC_KEY,
    ).toBeUndefined();
  });
});
