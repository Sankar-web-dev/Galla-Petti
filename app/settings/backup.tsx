import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FileUp,
  ShieldAlert,
  Trash2,
} from 'lucide-react-native';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { invalidateAllAppQueries } from '@/hooks/query-keys';
import { useClearAllData } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import {
  exportDatabaseBackup,
  exportTransactionsToCSV,
  pickBackupFile,
  restoreDatabaseBackup,
} from '@/services/backup';
import { useUIStore } from '@/stores/ui-store';
import type { BackupPayloadV1 } from '@/types';

export default function BackupSettingsScreen() {
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const showToast = useUIStore((s) => s.showToast);
  const clearAllMutation = useClearAllData();

  const [busy, setBusy] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<{
    fileName: string;
    payload: BackupPayloadV1;
  } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleExportCSV = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await exportTransactionsToCSV();
      showToast(`Exported ${res.count} transactions to CSV.`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to export CSV.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleExportJSON = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await exportDatabaseBackup();
      showToast(
        `Backup exported (${res.transactionCount} transactions).`,
        'success',
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to export JSON backup.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePickBackup = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const picked = await pickBackupFile();
      if (picked) {
        setPendingRestore(picked);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Invalid backup file.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    const target = pendingRestore;
    setPendingRestore(null);
    setBusy(true);
    try {
      await restoreDatabaseBackup(target.payload);
      await invalidateAllAppQueries(queryClient);
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      showToast(
        `Restored ${target.payload.data.transactions.length} transactions from backup.`,
        'success',
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to restore backup.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmClearAll = async () => {
    setConfirmClearOpen(false);
    setBusy(true);
    try {
      await clearAllMutation.mutateAsync();
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      showToast('All application data deleted and defaults restored.', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete data.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-slate-50 px-4 pt-4 dark:bg-slate-900"
      contentContainerStyle={{ paddingBottom: 48 }}
    >
      {/* Warning Banner */}
      <View className="mb-5 flex-row items-start rounded-3xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40">
        <AlertTriangle size={20} color="#F59E0B" />
        <View className="ml-3 flex-1">
          <Text className="text-sm font-bold text-amber-900 dark:text-amber-200">
            Local Storage Notice
          </Text>
          <Text className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-300">
            Galla Petti stores all records locally on your device without cloud sync.
            Uninstalling the application may permanently delete your financial
            data. Create regular JSON backups to keep your history safe.
          </Text>
        </View>
      </View>

      {/* Export Section */}
      <Text className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Export Data
      </Text>
      <View className="mb-5 gap-3">
        <Pressable
          onPress={handleExportCSV}
          disabled={busy}
          className="flex-row items-center rounded-3xl border border-slate-200 bg-white p-4 active:opacity-80 dark:border-slate-700 dark:bg-slate-800"
        >
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-950">
            <FileSpreadsheet size={22} color={colors.primary} />
          </View>
          <View className="ml-3.5 flex-1">
            <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Export Transactions as CSV
            </Text>
            <Text className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Open in Excel, LibreOffice Calc, or Google Sheets
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={handleExportJSON}
          disabled={busy}
          className="flex-row items-center rounded-3xl border border-slate-200 bg-white p-4 active:opacity-80 dark:border-slate-700 dark:bg-slate-800"
        >
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 dark:bg-blue-950">
            <Download size={22} color="#2563EB" />
          </View>
          <View className="ml-3.5 flex-1">
            <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Export Full Backup (JSON)
            </Text>
            <Text className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Includes transactions, categories, payment methods, budgets &
              settings
            </Text>
          </View>
        </Pressable>
      </View>

      {/* Restore Section */}
      <Text className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Import & Restore
      </Text>
      <View className="mb-6">
        <Pressable
          onPress={handlePickBackup}
          disabled={busy}
          className="flex-row items-center rounded-3xl border border-slate-200 bg-white p-4 active:opacity-80 dark:border-slate-700 dark:bg-slate-800"
        >
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 dark:bg-purple-950">
            <FileUp size={22} color="#9333EA" />
          </View>
          <View className="ml-3.5 flex-1">
            <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Restore from JSON Backup
            </Text>
            <Text className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Validates backup schema and atomically restores your database
            </Text>
          </View>
        </Pressable>
      </View>

      {/* Danger Zone */}
      <Text className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
        Danger Zone
      </Text>
      <Pressable
        onPress={() => setConfirmClearOpen(true)}
        disabled={busy}
        className="flex-row items-center rounded-3xl border border-red-200 bg-red-50 p-4 active:opacity-80 dark:border-red-900/60 dark:bg-red-950/40"
      >
        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-900/50">
          <Trash2 size={22} color="#DC2626" />
        </View>
        <View className="ml-3.5 flex-1">
          <Text className="text-sm font-bold text-red-700 dark:text-red-300">
            Delete All Application Data
          </Text>
          <Text className="mt-0.5 text-xs text-red-600/80 dark:text-red-400">
            Permanently erases all transactions, budgets, and custom settings
          </Text>
        </View>
        <ShieldAlert size={18} color="#DC2626" />
      </Pressable>

      {/* Restore Confirmation Dialog */}
      <ConfirmDialog
        visible={Boolean(pendingRestore)}
        title="Restore Backup?"
        message={
          pendingRestore
            ? `File "${pendingRestore.fileName}" contains ${pendingRestore.payload.data.transactions.length} transactions and ${pendingRestore.payload.data.budgets.length} budgets.\n\nRestoring will replace all current data on this device. Would you like to export your current data first?`
            : ''
        }
        secondaryLabel="Export Current Data First"
        onSecondary={handleExportJSON}
        confirmLabel="Replace & Restore"
        destructive
        onConfirm={handleConfirmRestore}
        onCancel={() => setPendingRestore(null)}
      />

      {/* Delete All Confirmation Dialog */}
      <ConfirmDialog
        visible={confirmClearOpen}
        title="Delete All Application Data?"
        message="This will permanently erase all your recorded income, expenses, budgets, and custom categories from this device. Default categories and payment methods will be reset."
        secondaryLabel="Export Backup Before Deleting"
        onSecondary={handleExportJSON}
        confirmLabel="Delete Everything"
        destructive
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </ScrollView>
  );
}
