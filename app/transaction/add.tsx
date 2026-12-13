import React from 'react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { useCreateTransaction } from '@/hooks/use-transactions';
import { useUIStore } from '@/stores/ui-store';
import type { TransactionType } from '@/types';
import { localDateSchema } from '@/validations';

export default function AddTransactionScreen() {
  const params = useLocalSearchParams<{ type?: string; date?: string }>();
  const createMutation = useCreateTransaction();
  const showToast = useUIStore((s) => s.showToast);

  const initialType: TransactionType =
    params.type === 'income' ? 'income' : 'expense';
  const parsedDate = localDateSchema.safeParse(params.date);
  const initialDate = parsedDate.success ? parsedDate.data : undefined;

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900">
      <Stack.Screen
        options={{
          title:
            initialType === 'income' ? 'Add Income' : 'Add Transaction',
        }}
      />
      <TransactionForm
        mode="create"
        initialType={initialType}
        initialDate={initialDate}
        onSubmitValues={async (payload) => {
          try {
            await createMutation.mutateAsync(payload);
            showToast(
              `${payload.type === 'income' ? 'Income' : 'Expense'} saved!`,
              'success',
            );
            router.back();
          } catch (err) {
            showToast(
              err instanceof Error
                ? err.message
                : 'Failed to save transaction.',
              'error',
            );
            throw err;
          }
        }}
      />
    </View>
  );
}
