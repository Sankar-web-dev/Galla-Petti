import { and, asc, desc, eq, gte, like, lte, or, sql } from 'drizzle-orm';
import { db } from '../index';
import { categories, paymentMethods, transactions } from '../schema';
import type {
  BalanceSummary,
  DailyTotal,
  MonthlyTotals,
  TransactionSortOption,
  TransactionType,
  TransactionWithDetails,
} from '@/types';
import { generateId } from '@/utils/id';
import { getMonthEnd, getMonthStart } from '@/utils/date';

export interface TransactionFilterParams {
  type?: TransactionType | 'all';
  categoryId?: string;
  paymentMethodId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  sort?: TransactionSortOption;
  limit?: number;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number; // integer paise > 0
  title: string;
  categoryId: string;
  paymentMethodId: string;
  note?: string | null;
  transactionDate: string; // YYYY-MM-DD
}

export type UpdateTransactionInput = CreateTransactionInput;

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  totalAmount: number;
  count: number;
}

export interface ReportAnalyticsData {
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
  expenseByCategory: CategoryBreakdownItem[];
}

function mapTransactionJoinRow(row: {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  categoryId: string;
  paymentMethodId: string;
  note: string | null;
  transactionDate: string;
  createdAt: number;
  updatedAt: number;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  paymentMethodName: string;
  paymentMethodIcon: string;
}): TransactionWithDetails {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    title: row.title,
    categoryId: row.categoryId,
    paymentMethodId: row.paymentMethodId,
    note: row.note,
    transactionDate: row.transactionDate,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    categoryName: row.categoryName,
    categoryIcon: row.categoryIcon,
    categoryColor: row.categoryColor,
    paymentMethodName: row.paymentMethodName,
    paymentMethodIcon: row.paymentMethodIcon,
  };
}

export async function getTransactions(
  filters: TransactionFilterParams = {},
): Promise<TransactionWithDetails[]> {
  const conditions = [];

  if (filters.type && filters.type !== 'all') {
    conditions.push(eq(transactions.type, filters.type));
  }
  if (filters.categoryId) {
    conditions.push(eq(transactions.categoryId, filters.categoryId));
  }
  if (filters.paymentMethodId) {
    conditions.push(eq(transactions.paymentMethodId, filters.paymentMethodId));
  }
  if (filters.startDate) {
    conditions.push(gte(transactions.transactionDate, filters.startDate));
  }
  if (filters.endDate) {
    conditions.push(lte(transactions.transactionDate, filters.endDate));
  }
  if (filters.search && filters.search.trim().length > 0) {
    const q = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        like(transactions.title, q),
        like(transactions.note, q),
        like(categories.name, q),
      ),
    );
  }

  let orderByClauses;
  switch (filters.sort) {
    case 'oldest':
      orderByClauses = [
        asc(transactions.transactionDate),
        asc(transactions.createdAt),
      ];
      break;
    case 'highest':
      orderByClauses = [
        desc(transactions.amount),
        desc(transactions.transactionDate),
      ];
      break;
    case 'lowest':
      orderByClauses = [
        asc(transactions.amount),
        desc(transactions.transactionDate),
      ];
      break;
    case 'newest':
    default:
      orderByClauses = [
        desc(transactions.transactionDate),
        desc(transactions.createdAt),
      ];
      break;
  }

  const baseQuery = db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      title: transactions.title,
      categoryId: transactions.categoryId,
      paymentMethodId: transactions.paymentMethodId,
      note: transactions.note,
      transactionDate: transactions.transactionDate,
      createdAt: transactions.createdAt,
      updatedAt: transactions.updatedAt,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      paymentMethodName: paymentMethods.name,
      paymentMethodIcon: paymentMethods.icon,
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .innerJoin(
      paymentMethods,
      eq(transactions.paymentMethodId, paymentMethods.id),
    )
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(...orderByClauses);

  const rows = filters.limit
    ? await baseQuery.limit(filters.limit)
    : await baseQuery;

  return rows.map(mapTransactionJoinRow);
}

export async function getTransactionById(
  id: string,
): Promise<TransactionWithDetails | null> {
  const rows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      title: transactions.title,
      categoryId: transactions.categoryId,
      paymentMethodId: transactions.paymentMethodId,
      note: transactions.note,
      transactionDate: transactions.transactionDate,
      createdAt: transactions.createdAt,
      updatedAt: transactions.updatedAt,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      paymentMethodName: paymentMethods.name,
      paymentMethodIcon: paymentMethods.icon,
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .innerJoin(
      paymentMethods,
      eq(transactions.paymentMethodId, paymentMethods.id),
    )
    .where(eq(transactions.id, id))
    .limit(1);

  return rows[0] ? mapTransactionJoinRow(rows[0]) : null;
}

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error('Transaction amount must be a positive integer in paise.');
  }

  const now = Date.now();
  const id = generateId('tx');

  await db.transaction(async (tx) => {
    const catRows = await tx
      .select()
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);

    if (catRows.length === 0) {
      throw new Error('Selected category no longer exists.');
    }
    if (catRows[0].type !== input.type) {
      throw new Error('Transaction type must match the selected category type.');
    }

    const pmRows = await tx
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.id, input.paymentMethodId))
      .limit(1);

    if (pmRows.length === 0) {
      throw new Error('Selected payment method no longer exists.');
    }

    await tx.insert(transactions).values({
      id,
      type: input.type,
      amount: input.amount,
      title: input.title.trim(),
      categoryId: input.categoryId,
      paymentMethodId: input.paymentMethodId,
      note: input.note?.trim() ? input.note.trim() : null,
      transactionDate: input.transactionDate,
      createdAt: now,
      updatedAt: now,
    });
  });

  return id;
}

export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
): Promise<void> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error('Transaction amount must be a positive integer in paise.');
  }

  const now = Date.now();

  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: transactions.id })
      .from(transactions)
      .where(eq(transactions.id, id))
      .limit(1);

    if (existing.length === 0) {
      throw new Error('Transaction not found.');
    }

    const catRows = await tx
      .select()
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);

    if (catRows.length === 0) {
      throw new Error('Selected category no longer exists.');
    }
    if (catRows[0].type !== input.type) {
      throw new Error('Transaction type must match the selected category type.');
    }

    const pmRows = await tx
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.id, input.paymentMethodId))
      .limit(1);

    if (pmRows.length === 0) {
      throw new Error('Selected payment method no longer exists.');
    }

    await tx
      .update(transactions)
      .set({
        type: input.type,
        amount: input.amount,
        title: input.title.trim(),
        categoryId: input.categoryId,
        paymentMethodId: input.paymentMethodId,
        note: input.note?.trim() ? input.note.trim() : null,
        transactionDate: input.transactionDate,
        updatedAt: now,
      })
      .where(eq(transactions.id, id));
  });
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.delete(transactions).where(eq(transactions.id, id));
}

export async function getAllTimeBalance(): Promise<BalanceSummary> {
  const rows = await db
    .select({
      totalIncome: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'income' THEN ${transactions.amount} ELSE 0 END), 0)`,
      totalExpense: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'expense' THEN ${transactions.amount} ELSE 0 END), 0)`,
    })
    .from(transactions);

  const totalIncome = Number(rows[0]?.totalIncome ?? 0);
  const totalExpense = Number(rows[0]?.totalExpense ?? 0);
  return {
    totalIncome,
    totalExpense,
    availableBalance: totalIncome - totalExpense,
  };
}

export async function getMonthlySummary(
  year: number,
  month: number,
): Promise<MonthlyTotals> {
  const start = getMonthStart(year, month);
  const end = getMonthEnd(year, month);

  const rows = await db
    .select({
      income: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'income' THEN ${transactions.amount} ELSE 0 END), 0)`,
      expense: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'expense' THEN ${transactions.amount} ELSE 0 END), 0)`,
    })
    .from(transactions)
    .where(
      and(
        gte(transactions.transactionDate, start),
        lte(transactions.transactionDate, end),
      ),
    );

  const income = Number(rows[0]?.income ?? 0);
  const expense = Number(rows[0]?.expense ?? 0);

  return {
    income,
    expense,
    netSavings: income - expense,
  };
}

/**
 * Single grouped SQLite query returning daily income & expense totals
 * for the requested calendar month.
 */
export async function getDailyTotalsForMonth(
  year: number,
  month: number,
): Promise<Record<string, DailyTotal>> {
  const start = getMonthStart(year, month);
  const end = getMonthEnd(year, month);

  const rows = await db
    .select({
      date: transactions.transactionDate,
      income: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'income' THEN ${transactions.amount} ELSE 0 END), 0)`,
      expense: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'expense' THEN ${transactions.amount} ELSE 0 END), 0)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .where(
      and(
        gte(transactions.transactionDate, start),
        lte(transactions.transactionDate, end),
      ),
    )
    .groupBy(transactions.transactionDate);

  const map: Record<string, DailyTotal> = {};
  for (const row of rows) {
    const income = Number(row.income);
    const expense = Number(row.expense);
    map[row.date] = {
      date: row.date,
      income,
      expense,
      net: income - expense,
      count: Number(row.count),
    };
  }
  return map;
}

export async function getReportAnalytics(
  startDate: string,
  endDate: string,
): Promise<ReportAnalyticsData> {
  const rangeCondition = and(
    gte(transactions.transactionDate, startDate),
    lte(transactions.transactionDate, endDate),
  );

  const [totalsRows, categoryRows] = await Promise.all([
    db
      .select({
        income: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'income' THEN ${transactions.amount} ELSE 0 END), 0)`,
        expense: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'expense' THEN ${transactions.amount} ELSE 0 END), 0)`,
      })
      .from(transactions)
      .where(rangeCondition),

    db
      .select({
        categoryId: categories.id,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        categoryColor: categories.color,
        totalAmount: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
        count: sql<number>`COUNT(*)`,
      })
      .from(transactions)
      .innerJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(rangeCondition, eq(transactions.type, 'expense')))
      .groupBy(categories.id)
      .orderBy(desc(sql`SUM(${transactions.amount})`)),
  ]);

  const totalIncome = Number(totalsRows[0]?.income ?? 0);
  const totalExpense = Number(totalsRows[0]?.expense ?? 0);

  return {
    totalIncome,
    totalExpense,
    netSavings: totalIncome - totalExpense,
    expenseByCategory: categoryRows.map((r) => ({
      categoryId: r.categoryId,
      categoryName: r.categoryName,
      categoryIcon: r.categoryIcon,
      categoryColor: r.categoryColor,
      totalAmount: Number(r.totalAmount),
      count: Number(r.count),
    })),
  };
}
