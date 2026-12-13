import React from 'react';
import { Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { CHART_PALETTE } from '@/constants/colors';
import type { CategoryBreakdownItem } from '@/database/repositories/transactions.repo';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { formatCurrency } from '@/utils/currency';

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="mb-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
      <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
        {title}
      </Text>
      {subtitle ? (
        <Text className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {subtitle}
        </Text>
      ) : null}
      <View className="mt-4">{children}</View>
    </View>
  );
}

function NoChartData({ message }: { message: string }) {
  return (
    <View className="items-center justify-center rounded-2xl bg-slate-50 py-8 dark:bg-slate-900/60">
      <Text className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {message}
      </Text>
    </View>
  );
}

/**
 * Expense breakdown donut chart by category
 */
export function CategoryExpenseDonutChart({
  items,
  totalExpensePaise,
  currencySymbol,
  hideAmounts,
}: {
  items: CategoryBreakdownItem[];
  totalExpensePaise: number;
  currencySymbol: string;
  hideAmounts: boolean;
}) {
  const colors = useThemeColors();

  if (items.length === 0 || totalExpensePaise <= 0) {
    return (
      <ChartCard
        title="Where did the money go?"
        subtitle="Expenses by category"
      >
        <NoChartData message="No expenses recorded for this month." />
      </ChartCard>
    );
  }

  const pieData = items.map((item, idx) => ({
    value: item.totalAmount / 100,
    color: item.categoryColor || CHART_PALETTE[idx % CHART_PALETTE.length],
    text: `${Math.round((item.totalAmount / totalExpensePaise) * 100)}%`,
  }));

  return (
    <ChartCard
      title="Where did the money go?"
      subtitle="Expenses by category"
    >
      <View className="items-center">
        <PieChart
          data={pieData}
          donut
          isAnimated
          animationDuration={700}
          radius={88}
          innerRadius={56}
          innerCircleColor={colors.card}
          centerLabelComponent={() => (
            <View className="items-center justify-center px-2">
              <Text className="text-xs font-semibold uppercase text-slate-400">
                Total Spent
              </Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className="mt-0.5 text-base font-extrabold text-slate-900 dark:text-slate-50"
              >
                {formatCurrency(totalExpensePaise, currencySymbol, {
                  hidden: hideAmounts,
                  compact: true,
                })}
              </Text>
            </View>
          )}
        />
      </View>

      <View className="mt-4 gap-2.5">
        {items.slice(0, 6).map((item) => {
          const pct = ((item.totalAmount / totalExpensePaise) * 100).toFixed(1);
          return (
            <View
              key={item.categoryId}
              className="flex-row items-center justify-between"
            >
              <View className="flex-row items-center flex-1 pr-2">
                <View
                  style={{ backgroundColor: item.categoryColor }}
                  className="mr-2.5 h-3 w-3 rounded-full"
                />
                <Text
                  numberOfLines={1}
                  className="text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  {item.categoryName}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Text className="text-sm text-slate-500 dark:text-slate-400">
                  {pct}%
                </Text>
                <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  {formatCurrency(item.totalAmount, currencySymbol, {
                    hidden: hideAmounts,
                  })}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </ChartCard>
  );
}
