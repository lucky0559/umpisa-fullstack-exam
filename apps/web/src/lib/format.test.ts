import { formatRelative, workingDays } from './format';

const NOW = new Date('2026-12-16T12:00:00.000Z').getTime();
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe('formatRelative', () => {
  it('says "just now" for under a minute', () => {
    expect(formatRelative(ago(20_000), NOW)).toBe('just now');
  });
  it('uses minutes, hours and days', () => {
    expect(formatRelative(ago(5 * 60_000), NOW)).toBe('5 minutes ago');
    expect(formatRelative(ago(3 * 3_600_000), NOW)).toBe('3 hours ago');
    expect(formatRelative(ago(2 * 86_400_000), NOW)).toBe('2 days ago');
  });
  it('falls back to a calendar date after a week', () => {
    expect(formatRelative(ago(10 * 86_400_000), NOW)).toMatch(/Dec 6, 2026/);
  });
});

describe('workingDays', () => {
  it('pluralizes', () => {
    expect(workingDays(1)).toBe('1 working day');
    expect(workingDays(4)).toBe('4 working days');
  });
});
