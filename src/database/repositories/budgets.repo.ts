import { and, eq } from 'drizzle-orm';
import { db } from '../index';
import { budgets, settings } from '../schema';
import type { Budget } from '@/types';
import { generateId } from '@/utils/id';
import { SETTING_KEYS } from '@/constants/defaults';

export async function getBudgetForMonth(
  year: number,
  month: number,
): Promise<{
  budget: Budget | null;
  effectiveAmountPaise: number;
  isDefaultFallback: boolean;
}> {
  const rows = await db
    .select()
    .from(budgets)
    .where(and(eq(budgets.year, year), eq(budgets.month, month)))
    .limit(1);

  if (rows[0]) {
    return {
      budget: rows[0],
      effectiveAmountPaise: rows[0].amount,
      isDefaultFallback: false,
    };
  }

  const defaultRow = await db
    .select()
    .from(settings)
    .where(eq(settings.key, SETTING_KEYS.DEFAULT_MONTHLY_BUDGET_PAISE))
    .limit(1);

  const defaultAmount = Number(defaultRow[0]?.value ?? '0');
  if (Number.isInteger(defaultAmount) && defaultAmount > 0) {
    return {
      budget: null,
      effectiveAmountPaise: defaultAmount,
      isDefaultFallback: true,
    };
  }

  return {
    budget: null,
    effectiveAmountPaise: 0,
    isDefaultFallback: false,
  };
}

export async function upsertBudgetForMonth(
  year: number,
  month: number,
  amountPaise: number,
): Promise<Budget> {
  if (!Number.isInteger(amountPaise) || amountPaise < 0) {
    throw new Error('Budget amount must be a non-negative integer in paise.');
  }

  const now = Date.now();
  const existing = await db
    .select()
    .from(budgets)
    .where(and(eq(budgets.year, year), eq(budgets.month, month)))
    .limit(1);

  if (existing[0]) {
    const updated: Budget = {
      ...existing[0],
      amount: amountPaise,
      updatedAt: now,
    };
    await db
      .update(budgets)
      .set({ amount: amountPaise, updatedAt: now })
      .where(eq(budgets.id, existing[0].id));
    return updated;
  }

  const created: Budget = {
    id: generateId('bdg'),
    month,
    year,
    amount: amountPaise,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(budgets).values(created);
  return created;
}

export async function deleteBudgetForMonth(
  year: number,
  month: number,
): Promise<void> {
  await db
    .delete(budgets)
    .where(and(eq(budgets.year, year), eq(budgets.month, month)));
}
