import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  ArrowDownUp,
  Calendar,
  Filter,
  Search,
  X,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { EmptyState } from '@/components/ui/EmptyState';
import { useCategories } from '@/hooks/use-categories';
import { usePaymentMethods } from '@/hooks/use-payment-methods';
import { useAppSettings } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useTransactions } from '@/hooks/use-transactions';
import type {
  DateFilterPreset,
  TransactionSortOption,
  TransactionType,
  TransactionWithDetails,
} from '@/types';
import { formatCurrency } from '@/utils/currency';
import {
  formatDate,
  formatDateGroupHeader,
  getLocalDate,
  getMonthEnd,
  getMonthStart,
  getWeekBounds,
  localDateToDate,
  parseLocalDateParts,
} from '@/utils/date';

interface TransactionSection {
  title: string;
  date: string;
  dayIncome: number;
  dayExpense: number;
  data: TransactionWithDetails[];
}

const SORT_LABELS: Record<TransactionSortOption, string> = {
  newest: 'Newest First',
  oldest: 'Oldest First',
  highest: 'Highest Amount',
  lowest: 'Lowest Amount',
};

export default function TransactionsScreen() {
  const colors = useThemeColors();
  const { data: settings } = useAppSettings();
  const currencySymbol = settings?.currencySymbol ?? '₹';
  const hideAmounts = settings?.hideAmounts ?? false;

  const todayStr = getLocalDate();
  const todayParts = parseLocalDateParts(todayStr);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all');
  const [customStartDate, setCustomStartDate] = useState(
    getMonthStart(todayParts.year, todayParts.month),
  );
  const [customEndDate, setCustomEndDate] = useState(todayStr);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] =
    useState<string>('');
  const [sortOption, setSortOption] = useState<TransactionSortOption>('newest');

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [sortModalOpen, setSortModalOpen] = useState(false);
  const [pickingBound, setPickingBound] = useState<'start' | 'end' | null>(
    null,
  );

  const { data: categories = [] } = useCategories({ includeArchived: true });
  const { data: paymentMethods = [] } = usePaymentMethods({
    includeArchived: true,
  });

  const dateBounds = useMemo(() => {
    switch (datePreset) {
      case 'today':
        return { startDate: todayStr, endDate: todayStr };
      case 'week': {
        const w = getWeekBounds(todayStr);
        return { startDate: w.start, endDate: w.end };
      }
      case 'month':
        return {
          startDate: getMonthStart(todayParts.year, todayParts.month),
          endDate: getMonthEnd(todayParts.year, todayParts.month),
        };
      case 'custom':
        return {
          startDate:
            customStartDate <= customEndDate ? customStartDate : customEndDate,
          endDate:
            customStartDate <= customEndDate ? customEndDate : customStartDate,
        };
      case 'all':
      default:
        return { startDate: undefined, endDate: undefined };
    }
  }, [datePreset, todayStr, todayParts, customStartDate, customEndDate]);

  const { data: transactions = [], isLoading } = useTransactions({
    type: typeFilter,
    categoryId: selectedCategoryId || undefined,
    paymentMethodId: selectedPaymentMethodId || undefined,
    startDate: dateBounds.startDate,
    endDate: dateBounds.endDate,
    search,
    sort: sortOption,
  });

  const { sections, totalIncome, totalExpense } = useMemo(() => {
    const groupMap = new Map<string, TransactionSection>();
    let inc = 0;
    let exp = 0;

    for (const tx of transactions) {
      if (tx.type === 'income') inc += tx.amount;
      else exp += tx.amount;

      const existing = groupMap.get(tx.transactionDate);
      if (existing) {
        existing.data.push(tx);
        if (tx.type === 'income') existing.dayIncome += tx.amount;
        else existing.dayExpense += tx.amount;
      } else {
        groupMap.set(tx.transactionDate, {
          title: formatDateGroupHeader(tx.transactionDate, todayStr),
          date: tx.transactionDate,
          dayIncome: tx.type === 'income' ? tx.amount : 0,
          dayExpense: tx.type === 'expense' ? tx.amount : 0,
          data: [tx],
        });
      }
    }

    return {
      sections: Array.from(groupMap.values()),
      totalIncome: inc,
      totalExpense: exp,
    };
  }, [transactions, todayStr]);

  const activeFilterCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (datePreset !== 'all' ? 1 : 0) +
    (selectedCategoryId ? 1 : 0) +
    (selectedPaymentMethodId ? 1 : 0);

  const handleDatePickerChange = (
    event: DateTimePickerEvent,
    selected?: Date,
  ) => {
    const target = pickingBound;
    if (Platform.OS === 'android') {
      setPickingBound(null);
    }
    if (event.type === 'set' && selected && target) {
      const local = getLocalDate(selected);
      if (target === 'start') setCustomStartDate(local);
      else setCustomEndDate(local);
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      className="flex-1 bg-slate-50 dark:bg-slate-900"
    >
      {/* Top Bar */}
      <View className="px-4 pt-2 pb-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            Transactions
          </Text>

          <View className="flex-row gap-2">
            <Pressable
              onPress={() => setSortModalOpen(true)}
              className="flex-row items-center rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
            >
              <ArrowDownUp size={15} color={colors.textPrimary} />
              <Text className="ml-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                Sort
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setFilterModalOpen(true)}
              className={`flex-row items-center rounded-xl border px-3 py-2 ${
                activeFilterCount > 0
                  ? 'border-green-600 bg-green-50 dark:bg-green-950/60'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
              }`}
            >
              <Filter
                size={15}
                color={activeFilterCount > 0 ? colors.primary : colors.textPrimary}
              />
              <Text
                className={`ml-1.5 text-sm font-semibold ${
                  activeFilterCount > 0
                    ? 'text-green-700 dark:text-green-400'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Search Input */}
        <View className="mt-3 flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800">
          <Search size={17} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search title, category, or notes..."
            placeholderTextColor={colors.textSecondary}
            className="ml-2.5 flex-1 text-base text-slate-900 dark:text-slate-50"
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')}>
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Quick Type & Date Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-2.5"
          contentContainerStyle={{ gap: 8 }}
        >
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'expense', label: 'Expenses' },
              { key: 'income', label: 'Income' },
            ] as const
          ).map((item) => {
            const active = typeFilter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setTypeFilter(item.key)}
                className={`rounded-full px-3.5 py-1.5 ${
                  active
                    ? 'bg-green-600'
                    : 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    active
                      ? 'text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}

          {(
            [
              { key: 'today', label: 'Today' },
              { key: 'week', label: 'This Week' },
              { key: 'month', label: 'This Month' },
            ] as const
          ).map((preset) => {
            const active = datePreset === preset.key;
            return (
              <Pressable
                key={preset.key}
                onPress={() =>
                  setDatePreset((prev) =>
                    prev === preset.key ? 'all' : preset.key,
                  )
                }
                className={`rounded-full px-3.5 py-1.5 ${
                  active
                    ? 'bg-slate-900 dark:bg-slate-100'
                    : 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    active
                      ? 'text-white dark:text-slate-900'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Filtered Results Summary Strip */}
        <View className="mt-3 flex-row items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800">
          <Text className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {transactions.length}{' '}
            {transactions.length === 1 ? 'transaction' : 'transactions'}
          </Text>
          <View className="flex-row items-center gap-3">
            <Text className="text-sm font-bold text-green-600 dark:text-green-400">
              +
              {formatCurrency(totalIncome, currencySymbol, {
                hidden: hideAmounts,
              })}
            </Text>
            <Text className="text-sm font-bold text-red-600 dark:text-red-400">
              -
              {formatCurrency(totalExpense, currencySymbol, {
                hidden: hideAmounts,
              })}
            </Text>
          </View>
        </View>
      </View>

      {/* Grouped List */}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 100,
          paddingTop: 4,
        }}
        stickySectionHeadersEnabled={false}
        initialNumToRender={15}
        windowSize={10}
        ListEmptyComponent={
          !isLoading ? (
            <View className="mt-8">
              <EmptyState
                icon="Search"
                title="No matching transactions"
                subtitle={
                  activeFilterCount > 0 || search
                    ? 'Try clearing filters or changing your search query.'
                    : 'Tap the + button below to record your first transaction.'
                }
                actionLabel={
                  activeFilterCount > 0 || search
                    ? 'Reset Filters'
                    : 'Add Transaction'
                }
                onAction={() => {
                  if (activeFilterCount > 0 || search) {
                    setSearch('');
                    setTypeFilter('all');
                    setDatePreset('all');
                    setSelectedCategoryId('');
                    setSelectedPaymentMethodId('');
                  } else {
                    router.push('/transaction/add');
                  }
                }}
              />
            </View>
          ) : undefined
        }
        renderSectionHeader={({ section }) => (
          <View className="mt-3 mb-2 flex-row items-center justify-between px-1">
            <Text className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {section.title}
            </Text>
            <View className="flex-row items-center gap-2.5">
              {section.dayIncome > 0 ? (
                <Text className="text-sm font-semibold text-green-600 dark:text-green-400">
                  +
                  {formatCurrency(section.dayIncome, currencySymbol, {
                    hidden: hideAmounts,
                  })}
                </Text>
              ) : null}
              {section.dayExpense > 0 ? (
                <Text className="text-sm font-semibold text-red-600 dark:text-red-400">
                  -
                  {formatCurrency(section.dayExpense, currencySymbol, {
                    hidden: hideAmounts,
                  })}
                </Text>
              ) : null}
            </View>
          </View>
        )}
        renderItem={({ item, index }) => (
          <Animated.View
            entering={
              index < 8
                ? FadeInDown.duration(300).delay(index * 50)
                : undefined
            }
            className="mb-2"
          >
            <TransactionItem
              transaction={item}
              currencySymbol={currencySymbol}
              hideAmounts={hideAmounts}
              showDate={false}
              onPress={() =>
                router.push({
                  pathname: '/transaction/[id]',
                  params: { id: item.id },
                })
              }
            />
          </Animated.View>
        )}
      />

      {/* Sort Modal */}
      <Modal
        visible={sortModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSortModalOpen(false)}
      >
        <Pressable
          onPress={() => setSortModalOpen(false)}
          className="flex-1 justify-end bg-black/50"
        >
          <View className="rounded-t-3xl bg-white p-5 pb-8 dark:bg-slate-800">
            <Text className="mb-3 text-xl font-bold text-slate-900 dark:text-slate-50">
              Sort Transactions
            </Text>
            {(Object.keys(SORT_LABELS) as TransactionSortOption[]).map(
              (option) => {
                const active = sortOption === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      setSortOption(option);
                      setSortModalOpen(false);
                    }}
                    className={`mb-2 rounded-2xl px-4 py-3.5 ${
                      active
                        ? 'bg-green-50 border border-green-600 dark:bg-green-950/60'
                        : 'bg-slate-50 dark:bg-slate-900'
                    }`}
                  >
                    <Text
                      className={`text-base font-semibold ${
                        active
                          ? 'text-green-700 dark:text-green-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {SORT_LABELS[option]}
                    </Text>
                  </Pressable>
                );
              },
            )}
          </View>
        </Pressable>
      </Modal>

      {/* Filter Modal */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[85%] rounded-t-3xl bg-white p-5 pb-8 dark:bg-slate-800">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
                Filter Transactions
              </Text>
              <Pressable
                onPress={() => setFilterModalOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700"
              >
                <X size={18} color="#64748B" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Date Range */}
              <Text className="mb-2 text-sm font-bold uppercase text-slate-500 dark:text-slate-400">
                Date Range
              </Text>
              <View className="mb-3 flex-row flex-wrap gap-2">
                {(
                  [
                    { key: 'all', label: 'All Time' },
                    { key: 'today', label: 'Today' },
                    { key: 'week', label: 'This Week' },
                    { key: 'month', label: 'This Month' },
                    { key: 'custom', label: 'Custom Range' },
                  ] as const
                ).map((item) => {
                  const active = datePreset === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setDatePreset(item.key)}
                      className={`rounded-xl px-3.5 py-2 ${
                        active
                          ? 'bg-green-600'
                          : 'bg-slate-100 dark:bg-slate-700'
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          active
                            ? 'text-white'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {datePreset === 'custom' ? (
                <View className="mb-4 flex-row gap-2">
                  <Pressable
                    onPress={() => setPickingBound('start')}
                    className="flex-1 flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <Calendar size={15} color={colors.primary} />
                    <View className="ml-2">
                      <Text className="text-xs text-slate-400">From</Text>
                      <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        {formatDate(customStartDate, 'medium')}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => setPickingBound('end')}
                    className="flex-1 flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <Calendar size={15} color={colors.primary} />
                    <View className="ml-2">
                      <Text className="text-xs text-slate-400">To</Text>
                      <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        {formatDate(customEndDate, 'medium')}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              ) : null}

              {pickingBound ? (
                <DateTimePicker
                  value={localDateToDate(
                    pickingBound === 'start' ? customStartDate : customEndDate,
                  )}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={handleDatePickerChange}
                />
              ) : null}

              {/* Category Filter */}
              <Text className="mt-2 mb-2 text-sm font-bold uppercase text-slate-500 dark:text-slate-400">
                Category
              </Text>
              <View className="mb-4 flex-row flex-wrap gap-2">
                <Pressable
                  onPress={() => setSelectedCategoryId('')}
                  className={`rounded-xl px-3 py-2 ${
                    !selectedCategoryId
                      ? 'bg-green-600'
                      : 'bg-slate-100 dark:bg-slate-700'
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      !selectedCategoryId
                        ? 'text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    All Categories
                  </Text>
                </Pressable>
                {categories.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() =>
                        setSelectedCategoryId(active ? '' : cat.id)
                      }
                      className={`rounded-xl px-3 py-2 ${
                        active
                          ? 'bg-green-600'
                          : 'bg-slate-100 dark:bg-slate-700'
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          active
                            ? 'text-white'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Payment Method Filter */}
              <Text className="mb-2 text-sm font-bold uppercase text-slate-500 dark:text-slate-400">
                Payment Method
              </Text>
              <View className="mb-6 flex-row flex-wrap gap-2">
                <Pressable
                  onPress={() => setSelectedPaymentMethodId('')}
                  className={`rounded-xl px-3 py-2 ${
                    !selectedPaymentMethodId
                      ? 'bg-green-600'
                      : 'bg-slate-100 dark:bg-slate-700'
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      !selectedPaymentMethodId
                        ? 'text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    All Methods
                  </Text>
                </Pressable>
                {paymentMethods.map((pm) => {
                  const active = selectedPaymentMethodId === pm.id;
                  return (
                    <Pressable
                      key={pm.id}
                      onPress={() =>
                        setSelectedPaymentMethodId(active ? '' : pm.id)
                      }
                      className={`rounded-xl px-3 py-2 ${
                        active
                          ? 'bg-green-600'
                          : 'bg-slate-100 dark:bg-slate-700'
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          active
                            ? 'text-white'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {pm.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View className="flex-row gap-3 pt-2">
              <Pressable
                onPress={() => {
                  setTypeFilter('all');
                  setDatePreset('all');
                  setSelectedCategoryId('');
                  setSelectedPaymentMethodId('');
                }}
                className="flex-1 items-center rounded-2xl bg-slate-100 py-3.5 dark:bg-slate-700"
              >
                <Text className="text-base font-bold text-slate-700 dark:text-slate-200">
                  Reset All
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFilterModalOpen(false)}
                className="flex-1 items-center rounded-2xl bg-green-600 py-3.5"
              >
                <Text className="text-base font-bold text-white">Apply</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
