import { normalizePath } from './paths';

it.each([
  ['/requests/cmb1x9k2p0000abcd1234efgh?tab=1', '/requests/[id]'],
  ['/approvals///#top', '/approvals'],
  ['/?tab=1', '/'],
])('normalizes %s to %s', (input, expected) => {
  expect(normalizePath(input)).toBe(expected);
});
