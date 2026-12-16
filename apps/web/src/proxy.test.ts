/** @jest-environment node */
import { NextRequest } from 'next/server';
import { proxy } from './proxy';

const req = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, cookie ? { headers: { cookie } } : undefined);

describe('proxy', () => {
  it('redirects /requests without cookie to /login?next=%2Frequests', () => {
    const res = proxy(req('/requests'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/login?next=%2Frequests');
  });

  it('passes /requests with pirma_token cookie', () => {
    const res = proxy(req('/requests', 'pirma_token=abc'));
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-next')).toBe('1');
  });

  it('never redirects /login, even with a cookie', () => {
    expect(proxy(req('/login', 'pirma_token=stale')).headers.get('location')).toBeNull();
    expect(proxy(req('/login')).headers.get('location')).toBeNull();
  });

  it('keeps the query string in next', () => {
    const res = proxy(req('/requests?status=PENDING'));
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/login?next=%2Frequests%3Fstatus%3DPENDING',
    );
  });
});
