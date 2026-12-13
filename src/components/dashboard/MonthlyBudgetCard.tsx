import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AlertTriangle, ChevronRight, Target } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useThemeColors } from '@/hooks/use-theme-colors';
import {
  calculateBudgetProgress,
  calculateDailySpendingLimit,
} from '@/utils/calculations';
import { formatCurrency } from '@/utils/currency';
import { formatMonthYear } from '@/utils/date';

interface MonthlyBudgetCardProps {
  year: number;
  month: number;
  budgetAmountPaise: number;
  spentAmountPaise: number;
  currencySymbol: string;
  hideAmounts: boolean;
  onConfigurePress: () => void;
}

export function MonthlyBudgetCard({
  year,
  month,
  budgetAmountPaise,
  spentAmountPaise,
  currencySymbol,
  hideAmounts,
  onConfigurePress,
}: MonthlyBudgetCardProps) {
  const colors = useThemeColors();
  const monthLabel = formatMonthYear(year, month, true);
  const progress = calculateBudgetProgress(budgetAmountPaise, spentAmountPaise);
  const clampedWidth = Math.min(100, Math.max(0, progress.percentageConsumed));
  const progressAnim = useSharedValue(0);
  useEffect(() => {
    progressAnim.value = withTiming(clampedWidth, { duration: 600 });
  }, [clampedWidth, progressAnim]);
  const animatedBarStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value}%`,
  }));

  if (budgetAmountPaise <= 0) {
    return (
      <Pressable
        onPress={onConfigurePress}
        className="flex-row items-center justify-between rounded-2xl border border-dashed border-slate-300 bg-white p-4 active:opacity-80 dark:border-slate-600 dark:bg-slate-800"
      >
        <View className="flex-row items-center flex-1 pr-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-green-100 dark:bg-green-950">
            <Target size={20} color={colors.primary} />
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
              Set {monthLabel} Budget
            </Text>
            <Text className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Track your spending limit & daily allowance
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color="#64748B" />
      </Pressable>
    );
  }

  const dailyLimit = calculateDailySpendingLimit(
    budgetAmountPaise,
    spentAmountPaise,
    year,
    month,
  );

  const barColor = progress.isExceeded
    ? 'bg-red-600'
    : progress.isWarning80
      ? 'bg-amber-500'
      : 'bg-green-600';

  return (
    <Pressable
      onPress={onConfigurePress}
      className="rounded-2xl border border-slate-200 bg-white p-4 active:opacity-90 dark:border-slate-700 dark:bg-slate-800"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Target size={18} color={colors.primary} />
          <Text className="ml-2 text-base font-bold text-slate-900 dark:text-slate-50">
            {monthLabel} Monthly Budget
          </Text>
        </View>
        <Text
          className={`text-sm font-bold ${
            progress.isExceeded
              ? 'text-red-600 dark:text-red-400'
              : progress.isWarning80
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-green-600 dark:text-green-400'
          }`}
        >
          {progress.percentageConsumed.toFixed(1)}% used
        </Text>
      </View>

      {/* Progress Bar */}
      <View className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
        <Animated.View
          style={animatedBarStyle}
          className={`h-full rounded-full ${barColor}`}
        />
      </View>

      <View className="mt-3 flex-row justify-between">
        <View>
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            Spent
          </Text>
          <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(progress.spentAmount, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
        </View>

        <View className="items-center">
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            {progress.remainingAmount >= 0 ? 'Remaining' : 'Over Budget'}
          </Text>
          <Text
            className={`text-base font-bold ${
              progress.remainingAmount < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-green-600 dark:text-green-400'
            }`}
          >
            {formatCurrency(
              Math.abs(progress.remainingAmount),
              currencySymbol,
              { hidden: hideAmounts },
            )}
          </Text>
        </View>

        <View className="items-end">
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            Limit
          </Text>
          <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
            {formatCurrency(progress.budgetAmount, currencySymbol, {
              hidden: hideAmounts,
            })}
          </Text>
        </View>
      </View>

      {dailyLimit ? (
        <View className="mt-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900">
          <Text className="text-sm text-slate-600 dark:text-slate-300">
            Safe daily budget ({dailyLimit.remainingDays}{' '}
            {dailyLimit.remainingDays === 1 ? 'day' : 'days'} left):{' '}
            <Text className="font-bold text-green-600 dark:text-green-400">
              {formatCurrency(dailyLimit.dailyLimitPaise, currencySymbol, {
                hidden: hideAmounts,
              })}
              /day
            </Text>
          </Text>
        </View>
      ) : null}

      {progress.isExceeded ? (
        <View className="mt-2.5 flex-row items-center rounded-xl bg-red-50 px-3 py-2 dark:bg-red-950/50">
          <AlertTriangle size={15} color="#DC2626" />
          <Text className="ml-2 flex-1 text-sm font-semibold text-red-700 dark:text-red-300">
            Monthly spending has exceeded 100% of your budget limit.
          </Text>
        </View>
      ) : progress.isWarning80 ? (
        <View className="mt-2.5 flex-row items-center rounded-xl bg-amber-50 px-3 py-2 dark:bg-amber-950/50">
          <AlertTriangle size={15} color="#F59E0B" />
          <Text className="ml-2 flex-1 text-sm font-semibold text-amber-800 dark:text-amber-300">
            Heads up: You have reached {progress.percentageConsumed.toFixed(0)}%
            of your monthly budget.
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
