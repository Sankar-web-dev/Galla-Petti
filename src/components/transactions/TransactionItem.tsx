import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { TransactionWithDetails } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { DynamicIcon } from '@/components/ui/DynamicIcon';

interface TransactionItemProps {
  transaction: TransactionWithDetails;
  currencySymbol: string;
  hideAmounts?: boolean;
  onPress?: () => void;
  showDate?: boolean;
}

export function TransactionItem({
  transaction,
  currencySymbol,
  hideAmounts = false,
  onPress,
  showDate = true,
}: TransactionItemProps) {
  const isIncome = transaction.type === 'income';
  const amountColorClass = isIncome
    ? 'text-green-600 dark:text-green-400'
    : 'text-red-600 dark:text-red-400';

  const formattedAmount = formatCurrency(transaction.amount, currencySymbol, {
    hidden: hideAmounts,
  });
  const signedAmount = hideAmounts
    ? formattedAmount
    : `${isIncome ? '+' : '-'}${formattedAmount}`;

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-3 active:opacity-80 dark:border-slate-700 dark:bg-slate-800"
    >
      <View
        className="h-11 w-11 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${transaction.categoryColor}20` }}
      >
        <DynamicIcon
          name={transaction.categoryIcon}
          size={20}
          color={transaction.categoryColor}
        />
      </View>

      <View className="ml-3 flex-1 pr-2">
        <Text
          numberOfLines={1}
          className="text-base font-semibold text-slate-900 dark:text-slate-50"
        >
          {transaction.title}
        </Text>
        <View className="mt-1 flex-row flex-wrap items-center gap-x-2 gap-y-0.5">
          <Text className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {transaction.categoryName}
          </Text>
          <Text className="text-sm text-slate-300 dark:text-slate-600">•</Text>
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            {transaction.paymentMethodName}
          </Text>
          {showDate ? (
            <>
              <Text className="text-sm text-slate-300 dark:text-slate-600">
                •
              </Text>
              <Text className="text-sm text-slate-500 dark:text-slate-400">
                {formatDate(transaction.transactionDate, 'short')}
              </Text>
            </>
          ) : null}
        </View>
      </View>

      <View className="items-end">
        <Text className={`text-base font-bold ${amountColorClass}`}>
          {signedAmount}
        </Text>
        <View
          className={`mt-1 rounded-full px-2 py-0.5 ${
            isIncome
              ? 'bg-green-100 dark:bg-green-950'
              : 'bg-red-100 dark:bg-red-950'
          }`}
        >
          <Text
            className={`text-xs font-semibold uppercase tracking-wide ${amountColorClass}`}
          >
            {isIncome ? 'Income' : 'Expense'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
