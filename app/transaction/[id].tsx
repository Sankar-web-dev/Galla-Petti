import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Calendar, CreditCard, Edit3, FileText, Trash2 } from 'lucide-react-native';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAppSettings } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import {
  useDeleteTransaction,
  useTransactionDetail,
  useUpdateTransaction,
} from '@/hooks/use-transactions';
import { useUIStore } from '@/stores/ui-store';
import { formatCurrency } from '@/utils/currency';
import { formatDate } from '@/utils/date';

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: tx, isLoading } = useTransactionDetail(id);
  const { data: settings } = useAppSettings();
  const colors = useThemeColors();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();
  const showToast = useUIStore((s) => s.showToast);

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const currencySymbol = settings?.currencySymbol ?? '₹';
  const hideAmounts = settings?.hideAmounts ?? false;

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-900">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!tx) {
    return (
      <View className="flex-1 justify-center bg-slate-50 px-6 dark:bg-slate-900">
        <EmptyState
          icon="Receipt"
          title="Transaction not found"
          subtitle="This record may have been deleted."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const handleConfirmDelete = async () => {
    setConfirmDeleteOpen(false);
    try {
      await deleteMutation.mutateAsync(tx.id);
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      showToast('Transaction deleted.', 'info');
      router.back();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete transaction.',
        'error',
      );
    }
  };

  if (isEditing) {
    return (
      <View className="flex-1 bg-slate-50 dark:bg-slate-900">
        <Stack.Screen
          options={{
            title: 'Edit Transaction',
            headerRight: () => (
              <Pressable onPress={() => setIsEditing(false)} className="px-2">
                <Text className="text-base font-semibold text-slate-600 dark:text-slate-300">
                  Cancel
                </Text>
              </Pressable>
            ),
          }}
        />
        <TransactionForm
          mode="edit"
          initialTransaction={tx}
          onSubmitValues={async (payload) => {
            try {
              await updateMutation.mutateAsync({ id: tx.id, input: payload });
              showToast('Transaction updated!', 'success');
              setIsEditing(false);
            } catch (err) {
              showToast(
                err instanceof Error
                  ? err.message
                  : 'Failed to update transaction.',
                'error',
              );
              throw err;
            }
          }}
          onDeletePress={() => setConfirmDeleteOpen(true)}
        />
        <ConfirmDialog
          visible={confirmDeleteOpen}
          title="Delete Transaction?"
          message={`Are you sure you want to delete "${tx.title}"? This action cannot be undone.`}
          confirmLabel="Delete"
          destructive
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDeleteOpen(false)}
        />
      </View>
    );
  }

  const isIncome = tx.type === 'income';
  const formatted = formatCurrency(tx.amount, currencySymbol, {
    hidden: hideAmounts,
  });

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900">
      <Stack.Screen
        options={{
          title: 'Transaction Details',
          headerRight: () => (
            <Pressable
              onPress={() => setIsEditing(true)}
              className="flex-row items-center rounded-xl bg-green-100 px-3 py-1.5 dark:bg-green-950"
            >
              <Edit3 size={14} color={colors.primary} />
              <Text className="ml-1.5 text-sm font-bold text-green-700 dark:text-green-400">
                Edit
              </Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Hero Card */}
        <View className="items-center rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
          <View
            className="h-16 w-16 items-center justify-center rounded-2xl"
            style={{ backgroundColor: `${tx.categoryColor}20` }}
          >
            <DynamicIcon
              name={tx.categoryIcon}
              size={30}
              color={tx.categoryColor}
            />
          </View>

          <View
            className={`mt-3 rounded-full px-3 py-1 ${
              isIncome
                ? 'bg-green-100 dark:bg-green-950'
                : 'bg-red-100 dark:bg-red-950'
            }`}
          >
            <Text
              className={`text-sm font-bold uppercase tracking-wider ${
                isIncome
                  ? 'text-green-700 dark:text-green-400'
                  : 'text-red-700 dark:text-red-400'
              }`}
            >
              {isIncome ? 'Income' : 'Expense'}
            </Text>
          </View>

          <Text className="mt-3 text-center text-xl font-bold text-slate-900 dark:text-slate-50">
            {tx.title}
          </Text>

          <Text
            className={`mt-2 text-3xl font-extrabold ${
              isIncome
                ? 'text-green-600 dark:text-green-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {hideAmounts ? formatted : `${isIncome ? '+' : '-'}${formatted}`}
          </Text>
        </View>

        {/* Metadata Card */}
        <View className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <DetailRow
            icon={
              <DynamicIcon
                name={tx.categoryIcon}
                size={18}
                color={tx.categoryColor}
              />
            }
            label="Category"
            value={tx.categoryName}
          />
          <View className="my-3 h-px bg-slate-100 dark:bg-slate-700" />
          <DetailRow
            icon={<CreditCard size={18} color="#64748B" />}
            label="Payment Method"
            value={tx.paymentMethodName}
          />
          <View className="my-3 h-px bg-slate-100 dark:bg-slate-700" />
          <DetailRow
            icon={<Calendar size={18} color="#64748B" />}
            label="Date"
            value={formatDate(tx.transactionDate, 'full')}
          />
          {tx.note ? (
            <>
              <View className="my-3 h-px bg-slate-100 dark:bg-slate-700" />
              <DetailRow
                icon={<FileText size={18} color="#64748B" />}
                label="Notes"
                value={tx.note}
              />
            </>
          ) : null}
        </View>

        {/* Actions */}
        <View className="mt-6 flex-row gap-3">
          <Pressable
            onPress={() => setIsEditing(true)}
            className="flex-1 flex-row items-center justify-center rounded-2xl bg-green-600 py-3.5 active:opacity-85"
          >
            <Edit3 size={18} color="#FFFFFF" />
            <Text className="ml-2 text-base font-bold text-white">
              Edit Transaction
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setConfirmDeleteOpen(true)}
            className="flex-row items-center justify-center rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 active:opacity-80 dark:border-red-900 dark:bg-red-950/40"
          >
            <Trash2 size={18} color="#DC2626" />
          </Pressable>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmDeleteOpen}
        title="Delete Transaction?"
        message={`Are you sure you want to delete "${tx.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row items-start">
      <View className="mt-0.5 h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700">
        {icon}
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {label}
        </Text>
        <Text className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-50">
          {value}
        </Text>
      </View>
    </View>
  );
}
