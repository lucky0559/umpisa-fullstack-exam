import { countLeaveDays, isIsoDate } from './dates';

describe('dates', () => {
  it('counts Thu–Sat as 2 working days', () => {
    expect(countLeaveDays('2026-12-24', '2026-12-26')).toBe(2);
  });
  it('counts a full work week as 5', () => {
    expect(countLeaveDays('2026-12-21', '2026-12-25')).toBe(5);
  });
  it('counts a weekend as 0', () => {
    expect(countLeaveDays('2026-12-26', '2026-12-27')).toBe(0);
  });
  it('rejects impossible dates', () => {
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('2026-12-24')).toBe(true);
  });
});
