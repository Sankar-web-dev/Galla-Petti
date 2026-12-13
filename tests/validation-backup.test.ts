import { describe, expect, it } from 'vitest';
import {
  parseAndValidateBackupJson,
  serializeTransactionsToCSV,
} from '@/utils/backup-helpers';
import type { BackupPayloadV1, TransactionWithDetails } from '@/types';
import {
  backupPayloadSchema,
  spendingThresholdsSchema,
  transactionFormSchema,
} from '@/validations';

describe('Validation & Backup Integrity', () => {
  it('validates transaction form inputs strictly', () => {
    const valid = transactionFormSchema.safeParse({
      type: 'expense',
      amountInput: '250.50',
      title: 'Groceries',
      categoryId: 'cat_exp_groceries',
      paymentMethodId: 'pm_upi',
      transactionDate: '2026-12-12',
      note: 'Vegetables and milk',
    });
    expect(valid.success).toBe(true);

    const zeroAmount = transactionFormSchema.safeParse({
      type: 'expense',
      amountInput: '0',
      title: 'Free',
      categoryId: 'cat_exp_food',
      paymentMethodId: 'pm_cash',
      transactionDate: '2026-12-12',
    });
    expect(zeroAmount.success).toBe(false);

    const badDate = transactionFormSchema.safeParse({
      type: 'expense',
      amountInput: '100',
      title: 'Bad leap date',
      categoryId: 'cat_exp_food',
      paymentMethodId: 'pm_cash',
      transactionDate: '2026-02-29',
    });
    expect(badDate.success).toBe(false);
  });

  it('enforces ascending calendar spending thresholds', () => {
    expect(
      spendingThresholdsSchema.safeParse({
        tier1MaxPaise: 20000,
        tier2MaxPaise: 50000,
        tier3MaxPaise: 100000,
      }).success,
    ).toBe(true);

    expect(
      spendingThresholdsSchema.safeParse({
        tier1MaxPaise: 50000,
        tier2MaxPaise: 20000,
        tier3MaxPaise: 100000,
      }).success,
    ).toBe(false);
  });

  it('validates backup payload & rejects mismatched category types or missing references', () => {
    const validBackup: BackupPayloadV1 = {
      version: 1,
      app: 'Spendly',
      exportedAt: '2026-12-12T10:00:00.000Z',
      data: {
        categories: [
          {
            id: 'cat_exp_food',
            name: 'Food',
            type: 'expense',
            icon: 'Utensils',
            color: '#EA580C',
            isDefault: true,
            isArchived: false,
            createdAt: 1700000000000,
            updatedAt: 1700000000000,
          },
        ],
        paymentMethods: [
          {
            id: 'pm_upi',
            name: 'UPI',
            icon: 'QrCode',
            isArchived: false,
            createdAt: 1700000000000,
          },
        ],
        transactions: [
          {
            id: 'tx_1',
            type: 'expense',
            amount: 15000,
            title: 'Lunch',
            categoryId: 'cat_exp_food',
            paymentMethodId: 'pm_upi',
            note: null,
            transactionDate: '2026-12-12',
            createdAt: 1700000000000,
            updatedAt: 1700000000000,
          },
        ],
        budgets: [
          {
            id: 'bdg_1',
            month: 12,
            year: 2026,
            amount: 1000000,
            createdAt: 1700000000000,
            updatedAt: 1700000000000,
          },
        ],
        settings: [
          {
            key: 'theme',
            value: 'system',
            updatedAt: 1700000000000,
          },
        ],
      },
    };

    expect(backupPayloadSchema.safeParse(validBackup).success).toBe(true);

    // Mismatched transaction type vs category type
    const invalidTypeBackup: BackupPayloadV1 = {
      ...validBackup,
      data: {
        ...validBackup.data,
        transactions: [
          {
            ...validBackup.data.transactions[0],
            type: 'income',
          },
        ],
      },
    };
    expect(backupPayloadSchema.safeParse(invalidTypeBackup).success).toBe(false);
    expect(() => parseAndValidateBackupJson('not json')).toThrow(
      'not valid JSON',
    );
    expect(() =>
      parseAndValidateBackupJson(JSON.stringify(invalidTypeBackup)),
    ).toThrow('Invalid backup format');
  });

  it('escapes CSV values cleanly', () => {
    const rows: TransactionWithDetails[] = [
      {
        id: 'tx_1',
        type: 'expense',
        amount: 25050,
        title: 'Dinner, "Cafe"',
        categoryId: 'cat_exp_food',
        paymentMethodId: 'pm_upi',
        note: 'Line 1\nLine 2',
        transactionDate: '2026-12-12',
        createdAt: 1700000000000,
        updatedAt: 1700000000000,
        categoryName: 'Food',
        categoryIcon: 'Utensils',
        categoryColor: '#EA580C',
        paymentMethodName: 'UPI',
        paymentMethodIcon: 'QrCode',
      },
    ];

    const csv = serializeTransactionsToCSV(rows);
    expect(csv).toContain('"Dinner, ""Cafe"""');
    expect(csv).toContain('250.50');
    expect(csv).toContain('25050');
    expect(csv).toContain('"Line 1\nLine 2"');
  });
});
