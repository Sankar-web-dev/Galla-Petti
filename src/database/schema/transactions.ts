import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { categories } from './categories';
import { paymentMethods } from './payment-methods';

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    amount: integer('amount').notNull(), // stored in integer paise
    title: text('title').notNull(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    paymentMethodId: text('payment_method_id')
      .notNull()
      .references(() => paymentMethods.id, { onDelete: 'restrict' }),
    note: text('note'),
    transactionDate: text('transaction_date').notNull(), // YYYY-MM-DD local calendar date
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    index('idx_transactions_date').on(table.transactionDate),
    index('idx_transactions_type').on(table.type),
    index('idx_transactions_category').on(table.categoryId),
    index('idx_transactions_payment_method').on(table.paymentMethodId),
    index('idx_transactions_date_type').on(table.transactionDate, table.type),
  ],
);
