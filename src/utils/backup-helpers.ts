import type { BackupPayloadV1, TransactionWithDetails } from '@/types';
import { backupPayloadSchema } from '@/validations';

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

/**
 * Pure serializer for CSV export.
 */
export function serializeTransactionsToCSV(
  rows: TransactionWithDetails[],
): string {
  const header = [
    'ID',
    'Date',
    'Type',
    'Title',
    'Category',
    'Payment Method',
    'Amount (INR)',
    'Amount (Paise)',
    'Notes',
  ].join(',');

  const lines = rows.map((tx) => {
    const rupees = (tx.amount / 100).toFixed(2);
    return [
      escapeCsvCell(tx.id),
      escapeCsvCell(tx.transactionDate),
      escapeCsvCell(tx.type),
      escapeCsvCell(tx.title),
      escapeCsvCell(tx.categoryName),
      escapeCsvCell(tx.paymentMethodName),
      escapeCsvCell(rupees),
      escapeCsvCell(String(tx.amount)),
      escapeCsvCell(tx.note ?? ''),
    ].join(',');
  });

  return [header, ...lines].join('\n');
}

export function parseAndValidateBackupJson(rawText: string): BackupPayloadV1 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  const result = backupPayloadSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new Error(
      firstIssue
        ? `Invalid backup format: ${firstIssue.message}`
        : 'Invalid backup file.',
    );
  }

  return result.data;
}
