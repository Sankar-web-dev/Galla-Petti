import { describe, expect, it } from 'vitest';
import {
  addMonths,
  getCalendarDays,
  getDaysInMonth,
  getMonthEnd,
  getMonthStart,
  getRemainingDaysInMonth,
  getWeekBounds,
  isLeapYear,
} from '@/utils/date';

describe('Calendar & Local Date Utilities', () => {
  it('handles leap years accurately including century rules', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);

    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getMonthEnd(2024, 2)).toBe('2024-02-29');
    expect(getMonthEnd(2026, 2)).toBe('2026-02-28');
    expect(getMonthStart(2026, 2)).toBe('2026-02-01');
  });

  it('handles month and year transitions cleanly', () => {
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths(2026, 3, -3)).toEqual({ year: 2025, month: 12 });
  });

  it('generates Monday-first 7-column calendar grids with correct length & flags', () => {
    // Feb 2026: Feb 1 is Sunday -> Monday-first offset is 6 -> 6 + 28 = 34 -> 35 cells (5 rows)
    const feb2026 = getCalendarDays(2026, 2, '2026-02-15');
    expect(feb2026).toHaveLength(35);
    expect(feb2026[0].date).toBe('2026-01-26'); // Monday
    expect(feb2026[0].inCurrentMonth).toBe(false);
    expect(feb2026[6].date).toBe('2026-02-01'); // Sunday
    expect(feb2026[6].inCurrentMonth).toBe(true);

    const todayCell = feb2026.find((c) => c.date === '2026-02-15');
    expect(todayCell?.isToday).toBe(true);
    expect(todayCell?.isFuture).toBe(false);

    const futureCell = feb2026.find((c) => c.date === '2026-02-20');
    expect(futureCell?.isFuture).toBe(true);
  });

  it('computes Monday-Sunday week bounds and remaining/elapsed days', () => {
    // 2026-12-12 is Saturday
    expect(getWeekBounds('2026-12-12')).toEqual({
      start: '2026-12-07',
      end: '2026-12-13',
    });

    expect(getRemainingDaysInMonth(2026, 12, '2026-12-22')).toBe(10); // Dec 22..31 inclusive
    expect(getRemainingDaysInMonth(2026, 11, '2026-12-12')).toBe(0); // Completed month
  });
});
