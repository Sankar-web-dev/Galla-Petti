import type { CalendarDayCell } from '@/types';

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_NAMES_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_NAMES_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Returns local calendar date as YYYY-MM-DD without UTC conversion drift.
 */
export function getLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD local calendar string into year, month (1-12), day (1-31).
 */
export function parseLocalDateParts(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid local date format: ${dateStr}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${dateStr}`);
  }
  return { year, month, day };
}

/**
 * Converts a YYYY-MM-DD local date string to a local Date at midnight.
 */
export function localDateToDate(dateStr: string): Date {
  const { year, month, day } = parseLocalDateParts(dateStr);
  return new Date(year, month - 1, day);
}

/**
 * Checks whether a year is a leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the number of days in a given year and month (1-12).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Returns YYYY-MM-DD for the first day of the given year and month (1-12).
 */
export function getMonthStart(year: number, month: number): string {
  return `${year}-${pad2(month)}-01`;
}

/**
 * Returns YYYY-MM-DD for the last day of the given year and month (1-12).
 */
export function getMonthEnd(year: number, month: number): string {
  const days = getDaysInMonth(year, month);
  return `${year}-${pad2(month)}-${pad2(days)}`;
}

/**
 * Adds (or subtracts) deltaMonths from a year/month pair safely across year boundaries.
 */
export function addMonths(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

/**
 * Adds days to a YYYY-MM-DD local date string.
 */
export function addDays(dateStr: string, deltaDays: number): string {
  const { year, month, day } = parseLocalDateParts(dateStr);
  const d = new Date(year, month - 1, day + deltaDays);
  return getLocalDate(d);
}

/**
 * Returns Monday-Sunday week bounds for a given YYYY-MM-DD local date.
 */
export function getWeekBounds(dateStr: string): { start: string; end: string } {
  const d = localDateToDate(dateStr);
  const jsDay = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const start = addDays(dateStr, mondayOffset);
  const end = addDays(start, 6);
  return { start, end };
}

/**
 * Formats a YYYY-MM-DD date string for display.
 */
export function formatDate(
  dateStr: string,
  style: 'short' | 'medium' | 'full' | 'dayMonth' = 'medium',
): string {
  const { year, month, day } = parseLocalDateParts(dateStr);
  const dateObj = new Date(year, month - 1, day);
  const monthShort = MONTH_NAMES_SHORT[month - 1];
  const monthFull = MONTH_NAMES_FULL[month - 1];
  const weekdayShort = WEEKDAY_NAMES_SHORT[dateObj.getDay()];
  const weekdayFull = WEEKDAY_NAMES_FULL[dateObj.getDay()];

  switch (style) {
    case 'short':
      return `${day} ${monthShort}`;
    case 'dayMonth':
      return `${weekdayShort}, ${day} ${monthShort}`;
    case 'full':
      return `${weekdayFull}, ${day} ${monthFull} ${year}`;
    case 'medium':
    default:
      return `${day} ${monthShort} ${year}`;
  }
}

/**
 * Formats a human-friendly relative date label for transaction groups.
 */
export function formatDateGroupHeader(
  dateStr: string,
  todayStr: string = getLocalDate(),
): string {
  if (dateStr === todayStr) return 'Today';
  if (dateStr === addDays(todayStr, -1)) return 'Yesterday';
  return formatDate(dateStr, 'dayMonth') + ` ${dateStr.slice(0, 4)}`;
}

export function formatMonthYear(
  year: number,
  month: number,
  short: boolean = false,
): string {
  const name = short ? MONTH_NAMES_SHORT[month - 1] : MONTH_NAMES_FULL[month - 1];
  return `${name} ${year}`;
}

/**
 * Builds a Monday-first 7-column calendar grid (35 or 42 cells) for the given month.
 * Uses local calendar strings to avoid timezone drift.
 */
export function getCalendarDays(
  year: number,
  month: number,
  todayStr: string = getLocalDate(),
): CalendarDayCell[] {
  const firstDayOfMonth = new Date(year, month - 1, 1);
  // Convert JS Sun=0..Sat=6 to Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInCurrentMonth = getDaysInMonth(year, month);
  const totalCells = Math.ceil((startOffset + daysInCurrentMonth) / 7) * 7;

  const firstGridDate = new Date(year, month - 1, 1 - startOffset);
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(
      firstGridDate.getFullYear(),
      firstGridDate.getMonth(),
      firstGridDate.getDate() + i,
    );
    const dateStr = getLocalDate(cellDate);
    const inCurrentMonth =
      cellDate.getFullYear() === year && cellDate.getMonth() === month - 1;

    cells.push({
      date: dateStr,
      dayNumber: cellDate.getDate(),
      inCurrentMonth,
      isToday: dateStr === todayStr,
      isFuture: dateStr > todayStr,
    });
  }

  return cells;
}

/**
 * Returns remaining calendar days in the specified month including today.
 * Returns 0 for completed past months. Returns full days in month for future months.
 */
export function getRemainingDaysInMonth(
  year: number,
  month: number,
  todayStr: string = getLocalDate(),
): number {
  const today = parseLocalDateParts(todayStr);
  const daysInMonth = getDaysInMonth(year, month);

  if (year < today.year || (year === today.year && month < today.month)) {
    return 0; // Completed month
  }

  if (year > today.year || (year === today.year && month > today.month)) {
    return daysInMonth; // Future month
  }

  return Math.max(0, daysInMonth - today.day + 1);
}

/**
 * Returns a time-of-day greeting based on local hour.
 */
export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getMonthShortName(month: number): string {
  return MONTH_NAMES_SHORT[month - 1] ?? '';
}

export function getMonthFullName(month: number): string {
  return MONTH_NAMES_FULL[month - 1] ?? '';
}
