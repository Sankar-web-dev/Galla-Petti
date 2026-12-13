import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const budgets = sqliteTable(
  'budgets',
  {
    id: text('id').primaryKey(),
    month: integer('month').notNull(), // 1..12
    year: integer('year').notNull(),
    amount: integer('amount').notNull(), // stored in integer paise
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [uniqueIndex('uq_budgets_month_year').on(table.month, table.year)],
);
