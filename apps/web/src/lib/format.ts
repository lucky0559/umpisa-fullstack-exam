const dateTime = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });
// Date-only values (YYYY-MM-DD) are calendar days, so format them in UTC to avoid shifting a day.
const calendarDay = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'UTC' });

export const formatDateTime = (iso: string): string => dateTime.format(new Date(iso));

export const formatIsoDate = (day: string): string =>
  calendarDay.format(new Date(`${day}T00:00:00.000Z`));

export const workingDays = (n: number): string => `${n} working ${n === 1 ? 'day' : 'days'}`;

/** "5 minutes ago" for recent items, a calendar date after a week. */
export function formatRelative(iso: string, now: number = Date.now()): string {
  const seconds = Math.floor((now - new Date(iso).getTime()) / 1000);
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'} ago`;
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return unit(Math.floor(seconds / 60), 'minute');
  if (seconds < 86_400) return unit(Math.floor(seconds / 3600), 'hour');
  if (seconds < 7 * 86_400) return unit(Math.floor(seconds / 86_400), 'day');
  return formatDateTime(iso);
}

const titleCase = (v: string): string => v.charAt(0) + v.slice(1).toLowerCase();
export const label = titleCase;
