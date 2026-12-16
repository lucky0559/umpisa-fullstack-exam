import { safeNext } from './hooks';

it('preserves a protected page and its filters after login', () => {
  expect(safeNext('/requests?status=PENDING')).toBe('/requests?status=PENDING');
});

it.each([null, 'https://example.test', '//example.test', '/\\example.test', '/\t/example.test'])(
  'falls back to the dashboard for an invalid login destination (%s)',
  (url) => expect(safeNext(url)).toBe('/dashboard'),
);
