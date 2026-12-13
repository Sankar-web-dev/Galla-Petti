import { describe, expect, it } from 'vitest';
import {
  calculateBudgetProgress,
  calculateDailySpendingLimit,
  getSpendingLevel,
} from '@/utils/calculations';

describe('Financial Calculations', () => {
  it('calculates budget progress, 80% warning, >100% exceedance, and daily limit', () => {
    const prog85 = calculateBudgetProgress(1000000, 850000);
    expect(prog85.remainingAmount).toBe(150000);
    expect(prog85.percentageConsumed).toBe(85);
    expect(prog85.isWarning80).toBe(true);
    expect(prog85.isExceeded).toBe(false);

    const progOver = calculateBudgetProgress(1000000, 1100000);
    expect(progOver.remainingAmount).toBe(-100000);
    expect(progOver.isExceeded).toBe(true);

    // Example from prompt: Budget ₹10,000, Spent ₹6,500, Remaining ₹3,500, Remaining days 10 => ₹350/day
    const limit = calculateDailySpendingLimit(
      1000000,
      650000,
      2026,
      12,
      '2026-12-22',
    );
    expect(limit).toEqual({
      remainingDays: 10,
      dailyLimitPaise: 35000,
    });

    // Completed month returns null
    expect(
      calculateDailySpendingLimit(1000000, 650000, 2026, 11, '2026-12-12'),
    ).toBeNull();
  });

  it('computes spending thresholds correctly and excludes future dates', () => {
    expect(getSpendingLevel(0, { inCurrentMonth: true, isFuture: false })).toBe('none');
    expect(getSpendingLevel(15000, { inCurrentMonth: true, isFuture: false })).toBe('tier1');
    expect(getSpendingLevel(20000, { inCurrentMonth: true, isFuture: false })).toBe('tier1');
    expect(getSpendingLevel(45000, { inCurrentMonth: true, isFuture: false })).toBe('tier2');
    expect(getSpendingLevel(85000, { inCurrentMonth: true, isFuture: false })).toBe('tier3');
    expect(getSpendingLevel(125000, { inCurrentMonth: true, isFuture: false })).toBe('tier4');
    expect(getSpendingLevel(0, { inCurrentMonth: true, isFuture: true })).toBe('future');
    expect(getSpendingLevel(0, { inCurrentMonth: false, isFuture: false })).toBe('outside');
  });
});
