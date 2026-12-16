const dateTime = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });
// Date-only values (YYYY-MM-DD) are calendar days, so format them in UTC to avoid shifting a day.
const calendarDay = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'UTC' });

export const formatDateTime = (iso: string): string => dateTime.format(new Date(iso));

export const formatIsoDate = (day: string): string =>
  calendarDay.format(new Date(`${day}T00:00:00.000Z`));

export const workingDays = (n: number): string => `${n} working ${n === 1 ? 'day' : 'days'}`;

const titleCase = (v: string): string => v.charAt(0) + v.slice(1).toLowerCase();
export const label = titleCase;
