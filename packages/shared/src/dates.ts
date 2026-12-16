const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function toUtc(value: string): number | null {
  const m = ISO.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d
    ? t
    : null;
}

export function isIsoDate(value: string): boolean {
  return toUtc(value) !== null;
}

/** Inclusive count of Mon–Fri days between two YYYY-MM-DD dates, computed in UTC. */
export function countLeaveDays(start: string, end: string): number {
  const s = toUtc(start);
  const e = toUtc(end);
  if (s === null || e === null || e < s) return 0;
  let days = 0;
  for (let t = s; t <= e; t += 86_400_000) {
    const dow = new Date(t).getUTCDay();
    if (dow !== 0 && dow !== 6) days++;
  }
  return days;
}
