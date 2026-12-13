import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CategoryExpenseDonutChart } from '@/components/charts/ReportCharts';
import { useReportAnalytics } from '@/hooks/use-reports';
import { useAppSettings } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { formatCurrency } from '@/utils/currency';
import {
  addMonths,
  formatMonthYear,
  getLocalDate,
  getMonthEnd,
  getMonthStart,
  parseLocalDateParts,
} from '@/utils/date';

export default function ReportsScreen() {
  const colors = useThemeColors();
  const todayParts = parseLocalDateParts(getLocalDate());

  const [selectedYear, setSelectedYear] = useState(todayParts.year);
  const [selectedMonth, setSelectedMonth] = useState(todayParts.month);

  const { data: settings } = useAppSettings();
  const currencySymbol = settings?.currencySymbol ?? '₹';
  const hideAmounts = settings?.hideAmounts ?? false;

  const range = useMemo(
    () => ({
      startDate: getMonthStart(selectedYear, selectedMonth),
      endDate: getMonthEnd(selectedYear, selectedMonth),
    }),
    [selectedYear, selectedMonth],
  );

  const { data: analytics } = useReportAnalytics(range);
  const totalIncome = analytics?.totalIncome ?? 0;
  const totalExpense = analytics?.totalExpense ?? 0;
  const netSavings = analytics?.netSavings ?? 0;

  const handleShiftMonth = (delta: number) => {
    const next = addMonths(selectedYear, selectedMonth, delta);
    setSelectedYear(next.year);
    setSelectedMonth(next.month);
  };

  return (
    <SafeAreaView
      edges={['top']}
      className="flex-1 bg-slate-50 dark:bg-slate-900"
    >
      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="mt-2 mb-3">
          <Text className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            Reports
          </Text>
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            See where your money went this month
          </Text>
        </View>

        {/* Month Navigator */}
        <View className="mb-4 flex-row items-center justify-between rounded-2xl border border-slate-200 bg-white px-2 py-2 dark:border-slate-700 dark:bg-slate-800">
          <Pressable
            onPress={() => handleShiftMonth(-1)}
            accessibilityLabel="Previous month"
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900"
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {formatMonthYear(selectedYear, selectedMonth)}
          </Text>
          <Pressable
            onPress={() => handleShiftMonth(1)}
            accessibilityLabel="Next month"
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900"
          >
            <ChevronRight size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Summary */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(100)}
          className="mb-4 flex-row gap-2"
        >
          <SummaryTile
            label="Income"
            value={formatCurrency(totalIncome, currencySymbol, {
              hidden: hideAmounts,
            })}
            tone="green"
          />
          <SummaryTile
            label="Expenses"
            value={formatCurrency(totalExpense, currencySymbol, {
              hidden: hideAmounts,
            })}
            tone="red"
          />
          <SummaryTile
            label="Saved"
            value={formatCurrency(netSavings, currencySymbol, {
              hidden: hideAmounts,
              showSign: true,
            })}
            tone={netSavings >= 0 ? 'green' : 'red'}
          />
        </Animated.View>

        {/* Category Breakdown */}
        <Animated.View entering={FadeInDown.duration(400).delay(200)}>
        <CategoryExpenseDonutChart
          items={analytics?.expenseByCategory ?? []}
          totalExpensePaise={totalExpense}
          currencySymbol={currencySymbol}
          hideAmounts={hideAmounts}
        />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'green' | 'red';
}) {
  const valueClass =
    tone === 'green'
      ? 'text-green-600 dark:text-green-400'
      : 'text-red-600 dark:text-red-400';

  return (
    <View className="flex-1 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
      <Text className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {label}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        className={`mt-1 text-base font-extrabold ${valueClass}`}
      >
        {value}
      </Text>
    </View>
  );
}
