import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Settings,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { MonthlyBudgetCard } from '@/components/dashboard/MonthlyBudgetCard';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { EmptyState } from '@/components/ui/EmptyState';
import { MonthYearPickerModal } from '@/components/ui/MonthYearPickerModal';
import { SETTING_KEYS } from '@/constants/defaults';
import { useMonthBudget } from '@/hooks/use-budgets';
import { useAppSettings, useUpdateSetting } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import {
  useAllTimeBalance,
  useMonthlySummary,
  useTransactions,
} from '@/hooks/use-transactions';
import { useUIStore } from '@/stores/ui-store';
import { formatMonthYear, getGreeting } from '@/utils/date';

export default function HomeDashboardScreen() {
  const colors = useThemeColors();

  const year = useUIStore((s) => s.dashboardYear);
  const month = useUIStore((s) => s.dashboardMonth);
  const setDashboardMonth = useUIStore((s) => s.setDashboardMonth);
  const shiftDashboardMonth = useUIStore((s) => s.shiftDashboardMonth);

  const [monthPickerOpen, setMonthPickerOpen] = useState(false);

  const { data: settings } = useAppSettings();
  const updateSetting = useUpdateSetting();
  const currencySymbol = settings?.currencySymbol ?? '₹';
  const hideAmounts = settings?.hideAmounts ?? false;

  const {
    data: balance,
    refetch: refetchBalance,
    isRefetching: isRefetchingBalance,
  } = useAllTimeBalance();
  const { data: monthlySummary, refetch: refetchMonthly } = useMonthlySummary(
    year,
    month,
  );
  const { data: budgetInfo, refetch: refetchBudget } = useMonthBudget(
    year,
    month,
  );
  const { data: recentTransactions = [], refetch: refetchRecent } =
    useTransactions({
      sort: 'newest',
      limit: 5,
    });

  const handleRefresh = async () => {
    await Promise.all([
      refetchBalance(),
      refetchMonthly(),
      refetchBudget(),
      refetchRecent(),
    ]);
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
        refreshControl={
          <RefreshControl
            refreshing={isRefetchingBalance}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View className="mt-2 mb-4 flex-row items-center justify-between">
          <View>
            <Text className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {getGreeting()}
            </Text>
            <Text className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              Galla Petti
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            {/* Month Selector */}
            <View className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-1.5 py-1 dark:border-slate-700 dark:bg-slate-800">
              <Pressable
                onPress={() => shiftDashboardMonth(-1)}
                className="h-8 w-8 items-center justify-center rounded-xl active:opacity-70"
                accessibilityLabel="Previous month"
              >
                <ChevronLeft size={17} color={colors.textSecondary} />
              </Pressable>
              <Pressable
                onPress={() => setMonthPickerOpen(true)}
                className="px-2 py-1"
              >
                <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  {formatMonthYear(year, month, true)}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => shiftDashboardMonth(1)}
                className="h-8 w-8 items-center justify-center rounded-xl active:opacity-70"
                accessibilityLabel="Next month"
              >
                <ChevronRight size={17} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Settings Button */}
            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityLabel="Open Settings"
              className="h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white active:opacity-75 dark:border-slate-700 dark:bg-slate-800"
            >
              <Settings size={20} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Balance Card */}
        <Animated.View entering={FadeInDown.duration(400)}>
        <BalanceCard
          availableBalancePaise={balance?.availableBalance ?? 0}
          monthIncomePaise={monthlySummary?.income ?? 0}
          monthExpensePaise={monthlySummary?.expense ?? 0}
          monthNetSavingsPaise={monthlySummary?.netSavings ?? 0}
          year={year}
          month={month}
          currencySymbol={currencySymbol}
          hideAmounts={hideAmounts}
          onToggleHideAmounts={() =>
            updateSetting.mutate({
              key: SETTING_KEYS.HIDE_AMOUNTS,
              value: hideAmounts ? 'false' : 'true',
            })
          }
        />
        </Animated.View>

        {/* Quick Actions */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(100)}
          className="mt-4 flex-row gap-3"
        >
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/transaction/add',
                params: { type: 'income' },
              })
            }
            className="flex-1 flex-row items-center justify-center rounded-2xl border border-green-200 bg-green-50 py-3.5 active:opacity-80 dark:border-green-900 dark:bg-green-950/60"
          >
            <View className="h-7 w-7 items-center justify-center rounded-full bg-green-600">
              <ArrowDownLeft size={16} color="#FFFFFF" />
            </View>
            <Text className="ml-2.5 text-base font-bold text-green-800 dark:text-green-300">
              Add Income
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({
                pathname: '/transaction/add',
                params: { type: 'expense' },
              })
            }
            className="flex-1 flex-row items-center justify-center rounded-2xl border border-red-200 bg-red-50 py-3.5 active:opacity-80 dark:border-red-900 dark:bg-red-950/60"
          >
            <View className="h-7 w-7 items-center justify-center rounded-full bg-red-600">
              <ArrowUpRight size={16} color="#FFFFFF" />
            </View>
            <Text className="ml-2.5 text-base font-bold text-red-800 dark:text-red-300">
              Add Expense
            </Text>
          </Pressable>
        </Animated.View>

        {/* Monthly Budget */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(200)}
          className="mt-5"
        >
          <MonthlyBudgetCard
            year={year}
            month={month}
            budgetAmountPaise={budgetInfo?.effectiveAmountPaise ?? 0}
            spentAmountPaise={monthlySummary?.expense ?? 0}
            currencySymbol={currencySymbol}
            hideAmounts={hideAmounts}
            onConfigurePress={() =>
              router.push({
                pathname: '/settings/budget',
                params: { year: String(year), month: String(month) },
              })
            }
          />
        </Animated.View>

        {/* Recent Transactions */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(300)}
          className="mt-5"
        >
          <View className="mb-2.5 flex-row items-center justify-between">
            <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
              Recent Transactions
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/transactions')}
              className="py-1 active:opacity-70"
            >
              <Text className="text-sm font-bold text-green-600 dark:text-green-400">
                View All
              </Text>
            </Pressable>
          </View>

          {recentTransactions.length === 0 ? (
            <EmptyState
              icon="Wallet"
              title="No transactions yet"
              subtitle="Start logging your income and daily expenses offline with Galla Petti."
              actionLabel="Add First Expense"
              onAction={() =>
                router.push({
                  pathname: '/transaction/add',
                  params: { type: 'expense' },
                })
              }
            />
          ) : (
            <View className="gap-2.5">
              {recentTransactions.map((tx, i) => (
                <Animated.View
                  key={tx.id}
                  entering={FadeInDown.duration(300).delay(350 + i * 60)}
                >
                <TransactionItem
                  transaction={tx}
                  currencySymbol={currencySymbol}
                  hideAmounts={hideAmounts}
                  onPress={() =>
                    router.push({
                      pathname: '/transaction/[id]',
                      params: { id: tx.id },
                    })
                  }
                />
                </Animated.View>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <MonthYearPickerModal
        visible={monthPickerOpen}
        year={year}
        month={month}
        onSelect={setDashboardMonth}
        onClose={() => setMonthPickerOpen(false)}
      />
    </SafeAreaView>
  );
}


