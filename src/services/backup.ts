import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { asc } from 'drizzle-orm';
import { db } from '@/database';
import {
  budgets,
  categories,
  paymentMethods,
  settings,
  transactions,
} from '@/database/schema';
import { getTransactions } from '@/database/repositories/transactions.repo';
import { resetSeedDefaults } from '@/database/seed';
import type { BackupPayloadV1 } from '@/types';
import {
  parseAndValidateBackupJson,
  serializeTransactionsToCSV,
} from '@/utils/backup-helpers';
import { getLocalDate } from '@/utils/date';
import { backupPayloadSchema } from '@/validations';

export { parseAndValidateBackupJson, serializeTransactionsToCSV };

export async function exportTransactionsToCSV(): Promise<{
  uri: string;
  count: number;
}> {
  const rows = await getTransactions({ sort: 'newest' });
  const csv = serializeTransactionsToCSV(rows);

  const fileName = `spendly-transactions-${getLocalDate()}.csv`;
  const file = new File(Paths.cache, fileName);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(csv);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Galla Petti Transactions (CSV)',
    UTI: 'public.comma-separated-values-text',
  });

  return { uri: file.uri, count: rows.length };
}

export async function buildBackupPayload(): Promise<BackupPayloadV1> {
  const [catRows, pmRows, txRows, budgetRows, settingRows] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.createdAt)),
    db.select().from(paymentMethods).orderBy(asc(paymentMethods.createdAt)),
    db.select().from(transactions).orderBy(asc(transactions.transactionDate)),
    db.select().from(budgets).orderBy(asc(budgets.year), asc(budgets.month)),
    db.select().from(settings).orderBy(asc(settings.key)),
  ]);

  return {
    version: 1,
    app: 'Spendly',
    exportedAt: new Date().toISOString(),
    data: {
      categories: catRows,
      paymentMethods: pmRows,
      transactions: txRows,
      budgets: budgetRows,
      settings: settingRows,
    },
  };
}

export async function exportDatabaseBackup(): Promise<{
  uri: string;
  transactionCount: number;
}> {
  const payload = await buildBackupPayload();
  const json = JSON.stringify(payload, null, 2);

  const fileName = `spendly-backup-${getLocalDate()}.json`;
  const file = new File(Paths.cache, fileName);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(json);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Export Galla Petti Backup (JSON)',
    UTI: 'public.json',
  });

  return {
    uri: file.uri,
    transactionCount: payload.data.transactions.length,
  };
}

export async function pickBackupFile(): Promise<{
  fileName: string;
  payload: BackupPayloadV1;
} | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/json', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (res.canceled || !res.assets || res.assets.length === 0) {
    return null;
  }

  const asset = res.assets[0];
  const file = new File(asset.uri);
  if (!file.exists) {
    throw new Error('Unable to read the selected backup file.');
  }

  const text = await file.text();
  const payload = parseAndValidateBackupJson(text);

  return {
    fileName: asset.name ?? 'backup.json',
    payload,
  };
}

export async function restoreDatabaseBackup(
  payload: BackupPayloadV1,
): Promise<void> {
  const validated = backupPayloadSchema.parse(payload);

  await db.transaction(async (tx) => {
    await tx.delete(transactions);
    await tx.delete(budgets);
    await tx.delete(categories);
    await tx.delete(paymentMethods);
    await tx.delete(settings);

    if (validated.data.categories.length > 0) {
      await tx.insert(categories).values(validated.data.categories);
    }

    if (validated.data.paymentMethods.length > 0) {
      await tx.insert(paymentMethods).values(validated.data.paymentMethods);
    }

    if (validated.data.transactions.length > 0) {
      await tx.insert(transactions).values(validated.data.transactions);
    }

    if (validated.data.budgets.length > 0) {
      await tx.insert(budgets).values(validated.data.budgets);
    }

    if (validated.data.settings.length > 0) {
      await tx.insert(settings).values(validated.data.settings);
    }
  });

  await resetSeedDefaults();
}
