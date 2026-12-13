import { SPENDING_LEVEL_COLORS } from '@/constants/colors';
import { DEFAULT_SPENDING_THRESHOLDS } from '@/constants/defaults';
import type {
  BudgetProgress,
  SpendingLevel,
  SpendingThresholds,
} from '@/types';
import { getLocalDate, getRemainingDaysInMonth } from './date';

export function calculateBudgetProgress(
  budgetPaise: number,
  spentPaise: number,
): BudgetProgress {
  if (budgetPaise <= 0) {
    return {
      budgetAmount: 0,
      spentAmount: spentPaise,
      remainingAmount: 0,
      percentageConsumed: 0,
      isWarning80: false,
      isExceeded: false,
    };
  }

  const remainingAmount = budgetPaise - spentPaise;
  const percentageConsumed = Math.round((spentPaise / budgetPaise) * 1000) / 10;

  return {
    budgetAmount: budgetPaise,
    spentAmount: spentPaise,
    remainingAmount,
    percentageConsumed,
    isWarning80: percentageConsumed >= 80 && percentageConsumed <= 100,
    isExceeded: spentPaise > budgetPaise,
  };
}

/**
 * Daily spending limit = max(0, remainingBudget / remainingDaysIncludingToday).
 * Returns null for completed past months or when no budget is configured.
 */
export function calculateDailySpendingLimit(
  budgetPaise: number,
  spentPaise: number,
  year: number,
  month: number,
  todayStr: string = getLocalDate(),
): {
  remainingDays: number;
  dailyLimitPaise: number;
} | null {
  if (budgetPaise <= 0) return null;

  const remainingDays = getRemainingDaysInMonth(year, month, todayStr);
  if (remainingDays <= 0) {
    // Completed month: do not display a daily spending recommendation
    return null;
  }

  const remainingBudget = Math.max(0, budgetPaise - spentPaise);
  const dailyLimitPaise = Math.floor(remainingBudget / remainingDays);

  return {
    remainingDays,
    dailyLimitPaise,
  };
}

export function getSpendingLevel(
  expensePaise: number,
  options: {
    inCurrentMonth?: boolean;
    isFuture?: boolean;
    thresholds?: SpendingThresholds;
  } = {},
): SpendingLevel {
  if (options.inCurrentMonth === false) return 'outside';
  if (options.isFuture) return 'future';

  const thresholds = options.thresholds ?? DEFAULT_SPENDING_THRESHOLDS;
  if (expensePaise <= 0) return 'none';
  if (expensePaise <= thresholds.tier1MaxPaise) return 'tier1';
  if (expensePaise <= thresholds.tier2MaxPaise) return 'tier2';
  if (expensePaise <= thresholds.tier3MaxPaise) return 'tier3';
  return 'tier4';
}

export function getSpendingColor(
  expensePaise: number,
  options: {
    isDark?: boolean;
    inCurrentMonth?: boolean;
    isFuture?: boolean;
    thresholds?: SpendingThresholds;
  } = {},
): { bg: string; text: string; border: string; level: SpendingLevel } {
  const level = getSpendingLevel(expensePaise, options);
  const scheme = options.isDark ? 'dark' : 'light';
  const colors = SPENDING_LEVEL_COLORS[scheme][level];
  return { ...colors, level };
}
