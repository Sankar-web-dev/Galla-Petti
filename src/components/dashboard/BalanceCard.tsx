import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, PiggyBank } from 'lucide-react-native';
import { formatCurrency } from '@/utils/currency';
import { formatMonthYear } from '@/utils/date';

interface BalanceCardProps {
  availableBalancePaise: number;
  monthIncomePaise: number;
  monthExpensePaise: number;
  monthNetSavingsPaise: number;
  year: number;
  month: number;
  currencySymbol: string;
  hideAmounts: boolean;
  onToggleHideAmounts: () => void;
}

export function BalanceCard({
  availableBalancePaise,
  monthIncomePaise,
  monthExpensePaise,
  monthNetSavingsPaise,
  year,
  month,
  currencySymbol,
  hideAmounts,
  onToggleHideAmounts,
}: BalanceCardProps) {
  const monthLabel = formatMonthYear(year, month, true);

  return (
    <View className="rounded-3xl bg-green-900 p-5 shadow-sm dark:bg-slate-800 dark:border dark:border-slate-700">
      {/* All-Time Available Balance */}
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-sm font-semibold uppercase tracking-wider text-green-200 dark:text-slate-400">
            Total Available Balance (All-Time)
          </Text>
          <Text className="mt-1.5 text-3xl font-extrabold text-white">
            {formatCurrency(availableBalancePaise, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
        </View>

        <Pressable
          onPress={onToggleHideAmounts}
          accessibilityLabel={
            hideAmounts ? 'Reveal financial amounts' : 'Hide financial amounts'
          }
          className="h-11 w-11 items-center justify-center rounded-2xl bg-white/15 active:opacity-80"
        >
          {hideAmounts ? (
            <EyeOff size={20} color="#FFFFFF" />
          ) : (
            <Eye size={20} color="#FFFFFF" />
          )}
        </Pressable>
      </View>

      {/* Divider separating all-time balance from selected month totals */}
      <View className="my-4 h-px bg-white/15" />

      <Text className="mb-2.5 text-sm font-semibold text-green-200 dark:text-slate-400">
        {monthLabel} Summary
      </Text>

      <View className="flex-row justify-between gap-2">
        <View className="flex-1 rounded-2xl bg-white/10 p-3">
          <View className="flex-row items-center">
            <ArrowDownLeft size={14} color="#86EFAC" />
            <Text className="ml-1 text-sm font-medium text-green-100">
              Income
            </Text>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="mt-1 text-base font-bold text-white"
          >
            {formatCurrency(monthIncomePaise, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
        </View>

        <View className="flex-1 rounded-2xl bg-white/10 p-3">
          <View className="flex-row items-center">
            <ArrowUpRight size={14} color="#FCA5A5" />
            <Text className="ml-1 text-sm font-medium text-green-100">
              Expenses
            </Text>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="mt-1 text-base font-bold text-white"
          >
            {formatCurrency(monthExpensePaise, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
        </View>

        <View className="flex-1 rounded-2xl bg-white/10 p-3">
          <View className="flex-row items-center">
            <PiggyBank size={14} color="#FDE68A" />
            <Text className="ml-1 text-sm font-medium text-green-100">
              Net Saved
            </Text>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className={`mt-1 text-base font-bold ${
              monthNetSavingsPaise < 0 ? 'text-red-300' : 'text-green-200'
            }`}
          >
            {formatCurrency(monthNetSavingsPaise, currencySymbol, {
              hidden: hideAmounts,
              showSign: true,
            })}
          </Text>
        </View>
      </View>
    </View>
  );
}
