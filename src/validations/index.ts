import { z } from 'zod';
import { parseAmountToPaise } from '@/utils/currency';

export const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return (
      dt.getFullYear() === y &&
      dt.getMonth() === m - 1 &&
      dt.getDate() === d
    );
  }, 'Please enter a valid calendar date');

export const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']),
  amountInput: z
    .string()
    .trim()
    .min(1, 'Amount is required')
    .refine(
      (val) => parseAmountToPaise(val) !== null,
      'Enter a valid positive amount (up to 2 decimal places)',
    ),
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(80, 'Title must be 80 characters or less'),
  categoryId: z.string().trim().min(1, 'Category is required'),
  paymentMethodId: z.string().trim().min(1, 'Payment method is required'),
  transactionDate: localDateSchema,
  note: z
    .string()
    .trim()
    .max(300, 'Notes must be 300 characters or less')
    .optional()
    .default(''),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required')
    .max(32, 'Category name must be 32 characters or less'),
  type: z.enum(['income', 'expense']),
  icon: z.string().trim().min(1, 'Please choose an icon'),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Please choose a valid colour'),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const paymentMethodFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Payment method name is required')
    .max(32, 'Name must be 32 characters or less'),
  icon: z.string().trim().min(1, 'Please choose an icon'),
});

export type PaymentMethodFormValues = z.infer<typeof paymentMethodFormSchema>;

export const budgetFormSchema = z.object({
  amountInput: z
    .string()
    .trim()
    .min(1, 'Monthly budget is required')
    .refine(
      (val) => parseAmountToPaise(val, { allowZero: true }) !== null,
      'Enter a valid budget amount (up to 2 decimal places)',
    ),
});

export type BudgetFormValues = z.infer<typeof budgetFormSchema>;

export const spendingThresholdsSchema = z
  .object({
    tier1MaxPaise: z.number().int().positive(),
    tier2MaxPaise: z.number().int().positive(),
    tier3MaxPaise: z.number().int().positive(),
  })
  .refine(
    (data) =>
      data.tier1MaxPaise < data.tier2MaxPaise &&
      data.tier2MaxPaise < data.tier3MaxPaise,
    'Thresholds must increase in order (Low < Medium < High)',
  );

const backupCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(['income', 'expense']),
  icon: z.string().min(1),
  color: z.string().min(1),
  isDefault: z.boolean(),
  isArchived: z.boolean(),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

const backupPaymentMethodSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  icon: z.string().min(1),
  isArchived: z.boolean(),
  createdAt: z.number().int().nonnegative(),
});

const backupTransactionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['income', 'expense']),
  amount: z.number().int().positive(),
  title: z.string().min(1),
  categoryId: z.string().min(1),
  paymentMethodId: z.string().min(1),
  note: z.string().nullable(),
  transactionDate: localDateSchema,
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

const backupBudgetSchema = z.object({
  id: z.string().min(1),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  amount: z.number().int().nonnegative(),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

const backupSettingSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
  updatedAt: z.number().int().nonnegative(),
});

export const backupPayloadSchema = z
  .object({
    version: z.literal(1),
    app: z.literal('Spendly'),
    exportedAt: z.string().min(1),
    data: z.object({
      categories: z.array(backupCategorySchema),
      paymentMethods: z.array(backupPaymentMethodSchema),
      transactions: z.array(backupTransactionSchema),
      budgets: z.array(backupBudgetSchema),
      settings: z.array(backupSettingSchema),
    }),
  })
  .superRefine((payload, ctx) => {
    const categoryMap = new Map(payload.data.categories.map((c) => [c.id, c]));
    const pmSet = new Set(payload.data.paymentMethods.map((p) => p.id));

    for (let i = 0; i < payload.data.transactions.length; i++) {
      const tx = payload.data.transactions[i];
      const cat = categoryMap.get(tx.categoryId);
      if (!cat) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Transaction "${tx.title}" references missing category "${tx.categoryId}"`,
          path: ['data', 'transactions', i, 'categoryId'],
        });
      } else if (cat.type !== tx.type) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Transaction "${tx.title}" type (${tx.type}) does not match category type (${cat.type})`,
          path: ['data', 'transactions', i, 'categoryId'],
        });
      }

      if (!pmSet.has(tx.paymentMethodId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Transaction "${tx.title}" references missing payment method "${tx.paymentMethodId}"`,
          path: ['data', 'transactions', i, 'paymentMethodId'],
        });
      }
    }
  });
