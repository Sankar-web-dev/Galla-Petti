import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SpendingCalendarGrid } from '@/components/calendar/SpendingCalendarGrid';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { MonthYearPickerModal } from '@/components/ui/MonthYearPickerModal';
import { DEFAULT_SPENDING_THRESHOLDS } from '@/constants/defaults';
import { useAppSettings } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import {
  useCalendarDailyTotals,
  useDeleteTransaction,
  useTransactions,
} from '@/hooks/use-transactions';
import { useUIStore } from '@/stores/ui-store';
import type { CalendarViewMode, TransactionWithDetails } from '@/types';
import { formatCurrency } from '@/utils/currency';
import {
  formatDate,
  formatMonthYear,
  getCalendarDays,
  getLocalDate,
  parseLocalDateParts,
} from '@/utils/date';

const VIEW_MODES: { key: CalendarViewMode; label: string }[] = [
  { key: 'expense', label: 'Expenses' },
  { key: 'income', label: 'Income' },
  { key: 'net', label: 'Net Balance' },
];

export default function SpendingCalendarScreen() {
  const colors = useThemeColors();
  const todayStr = getLocalDate();

  const year = useUIStore((s) => s.calendarYear);
  const month = useUIStore((s) => s.calendarMonth);
  const selectedDate = useUIStore((s) => s.selectedCalendarDate);
  const viewMode = useUIStore((s) => s.calendarViewMode);
  const setCalendarMonth = useUIStore((s) => s.setCalendarMonth);
  const shiftCalendarMonth = useUIStore((s) => s.shiftCalendarMonth);
  const setSelectedCalendarDate = useUIStore((s) => s.setSelectedCalendarDate);
  const jumpCalendarToToday = useUIStore((s) => s.jumpCalendarToToday);
  const setCalendarViewMode = useUIStore((s) => s.setCalendarViewMode);
  const showToast = useUIStore((s) => s.showToast);

  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<TransactionWithDetails | null>(null);

  const { data: settings } = useAppSettings();
  const currencySymbol = settings?.currencySymbol ?? '₹';
  const hideAmounts = settings?.hideAmounts ?? false;
  const thresholds =
    settings?.spendingThresholds ?? DEFAULT_SPENDING_THRESHOLDS;

  // Single grouped SQLite query for the entire calendar month
  const { data: dailyTotals = {} } = useCalendarDailyTotals(year, month);

  // Transactions for the currently selected date only
  const { data: selectedDayTransactions = [] } = useTransactions({
    startDate: selectedDate,
    endDate: selectedDate,
    sort: 'newest',
  });

  const deleteMutation = useDeleteTransaction();

  const cells = useMemo(
    () => getCalendarDays(year, month, todayStr),
    [year, month, todayStr],
  );

  const selectedDayStats = dailyTotals[selectedDate] ?? {
    date: selectedDate,
    income: 0,
    expense: 0,
    net: 0,
    count: 0,
  };

  const handleSelectCellDate = (date: string) => {
    setSelectedCalendarDate(date);
    const parts = parseLocalDateParts(date);
    if (parts.year !== year || parts.month !== month) {
      setCalendarMonth(parts.year, parts.month);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteMutation.mutateAsync(target.id);
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      showToast('Transaction deleted.', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete transaction.',
        'error',
      );
    }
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
        <View className="mt-2 mb-3 flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              Spending Calendar
            </Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              Tap any date to inspect daily spending
            </Text>
          </View>

          <Pressable
            onPress={jumpCalendarToToday}
            className="rounded-xl bg-green-100 px-3.5 py-2 active:opacity-80 dark:bg-green-950"
          >
            <Text className="text-sm font-bold text-green-700 dark:text-green-400">
              Today
            </Text>
          </Pressable>
        </View>

        {/* Month Navigation Bar */}
        <View className="mb-3 flex-row items-center justify-between rounded-2xl border border-slate-200 bg-white px-2 py-2 dark:border-slate-700 dark:bg-slate-800">
          <Pressable
            onPress={() => shiftCalendarMonth(-1)}
            accessibilityLabel="Previous month"
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 active:opacity-70 dark:bg-slate-900"
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() => setMonthPickerOpen(true)}
            className="rounded-xl px-4 py-1.5 active:opacity-70"
          >
            <Text className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
              {formatMonthYear(year, month)}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => shiftCalendarMonth(1)}
            accessibilityLabel="Next month"
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 active:opacity-70 dark:bg-slate-900"
          >
            <ChevronRight size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* View Mode Switcher */}
        <View className="mb-3 flex-row rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
          {VIEW_MODES.map((m) => {
            const active = viewMode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setCalendarViewMode(m.key)}
                className={`flex-1 items-center rounded-xl py-2 ${
                  active ? 'bg-white shadow-sm dark:bg-slate-700' : ''
                }`}
              >
                <Text
                  className={`text-sm font-bold ${
                    active
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Interactive 7-Column Calendar Grid */}
        <Animated.View entering={FadeInDown.duration(400).delay(100)}>
        <SpendingCalendarGrid
          cells={cells}
          dailyTotals={dailyTotals}
          selectedDate={selectedDate}
          viewMode={viewMode}
          thresholds={thresholds}
          currencySymbol={currencySymbol}
          hideAmounts={hideAmounts}
          isDark={colors.isDark}
          onSelectDate={handleSelectCellDate}
        />
        </Animated.View>

        {/* Selected Date Details Panel */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(200)}
          className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                Selected Date
              </Text>
              <Text className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-50">
                {formatDate(selectedDate, 'full')}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/transaction/add',
                  params: { date: selectedDate },
                })
              }
              className="flex-row items-center rounded-xl bg-green-600 px-3 py-2 active:opacity-85"
            >
              <Plus size={15} color="#FFFFFF" />
              <Text className="ml-1 text-sm font-bold text-white">Add</Text>
            </Pressable>
          </View>

          {/* Day Totals Strip */}
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1 rounded-2xl bg-green-50 p-2.5 dark:bg-green-950/50">
              <Text className="text-xs font-semibold text-green-700 dark:text-green-400">
                Income
              </Text>
              <Text className="mt-0.5 text-sm font-extrabold text-green-700 dark:text-green-300">
                {formatCurrency(selectedDayStats.income, currencySymbol, {
                  hidden: hideAmounts,
                })}
              </Text>
            </View>
            <View className="flex-1 rounded-2xl bg-red-50 p-2.5 dark:bg-red-950/50">
              <Text className="text-xs font-semibold text-red-700 dark:text-red-400">
                Expenses
              </Text>
              <Text className="mt-0.5 text-sm font-extrabold text-red-700 dark:text-red-300">
                {formatCurrency(selectedDayStats.expense, currencySymbol, {
                  hidden: hideAmounts,
                })}
              </Text>
            </View>
            <View className="flex-1 rounded-2xl bg-slate-100 p-2.5 dark:bg-slate-900">
              <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Net
              </Text>
              <Text
                className={`mt-0.5 text-sm font-extrabold ${
                  selectedDayStats.net >= 0
                    ? 'text-green-700 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatCurrency(selectedDayStats.net, currencySymbol, {
                  hidden: hideAmounts,
                  showSign: true,
                })}
              </Text>
            </View>
          </View>

          {/* Selected Date Transactions */}
          <View className="mt-3.5">
            {selectedDayTransactions.length === 0 ? (
              <EmptyState
                icon="Calendar"
                title="No transactions on this date"
                subtitle="Tap below to record an expense or income for this day."
                actionLabel="Add Transaction"
                onAction={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: { date: selectedDate },
                  })
                }
              />
            ) : (
              <View className="gap-2">
                {selectedDayTransactions.map((tx) => (
                  <View key={tx.id}>
                    <TransactionItem
                      transaction={tx}
                      currencySymbol={currencySymbol}
                      hideAmounts={hideAmounts}
                      showDate={false}
                      onPress={() =>
                        router.push({
                          pathname: '/transaction/[id]',
                          params: { id: tx.id },
                        })
                      }
                    />
                    <View className="mt-1 flex-row justify-end gap-3 px-1">
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/transaction/[id]',
                            params: { id: tx.id },
                          })
                        }
                      >
                        <Text className="text-sm font-semibold text-green-600 dark:text-green-400">
                          Edit / Details
                        </Text>
                      </Pressable>
                      <Pressable onPress={() => setDeleteTarget(tx)}>
                        <Text className="text-sm font-semibold text-red-600 dark:text-red-400">
                          Delete
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </Animated.View>

      </ScrollView>

      <MonthYearPickerModal
        visible={monthPickerOpen}
        year={year}
        month={month}
        onSelect={(y, m) => {
          setCalendarMonth(y, m);
          const todayParts = parseLocalDateParts(todayStr);
          setSelectedCalendarDate(
            y === todayParts.year && m === todayParts.month
              ? todayStr
              : `${y}-${String(m).padStart(2, '0')}-01`,
          );
        }}
        onClose={() => setMonthPickerOpen(false)}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Transaction?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
  );
}


