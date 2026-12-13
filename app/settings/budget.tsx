import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight, Target, Trash2 } from 'lucide-react-native';
import { MonthlyBudgetCard } from '@/components/dashboard/MonthlyBudgetCard';
import { SETTING_KEYS } from '@/constants/defaults';
import {
  useDeleteBudget,
  useMonthBudget,
  useUpsertBudget,
} from '@/hooks/use-budgets';
import { useAppSettings, useUpdateSetting } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useMonthlySummary } from '@/hooks/use-transactions';
import { useUIStore } from '@/stores/ui-store';
import {
  formatCurrency,
  paiseToInputString,
  parseAmountToPaise,
} from '@/utils/currency';
import {
  addMonths,
  formatMonthYear,
  getLocalDate,
  parseLocalDateParts,
} from '@/utils/date';

export default function BudgetSettingsScreen() {
  const colors = useThemeColors();
  const params = useLocalSearchParams<{ year?: string; month?: string }>();
  const todayParts = parseLocalDateParts(getLocalDate());

  const [year, setYear] = useState(
    params.year ? Number(params.year) || todayParts.year : todayParts.year,
  );
  const [month, setMonth] = useState(
    params.month ? Number(params.month) || todayParts.month : todayParts.month,
  );

  const { data: settings } = useAppSettings();
  const currencySymbol = settings?.currencySymbol ?? '₹';
  const hideAmounts = settings?.hideAmounts ?? false;

  const { data: budgetInfo } = useMonthBudget(year, month);
  const { data: monthlySummary } = useMonthlySummary(year, month);
  const upsertBudget = useUpsertBudget();
  const deleteBudget = useDeleteBudget();
  const updateSetting = useUpdateSetting();
  const showToast = useUIStore((s) => s.showToast);

  const [draftInput, setDraftInput] = useState<string | null>(null);
  const [applyAsDefault, setApplyAsDefault] = useState(false);

  const amountInput =
    draftInput !== null
      ? draftInput
      : budgetInfo && budgetInfo.effectiveAmountPaise > 0
        ? paiseToInputString(budgetInfo.effectiveAmountPaise)
        : '';

  const shiftMonth = (delta: number) => {
    const next = addMonths(year, month, delta);
    setYear(next.year);
    setMonth(next.month);
    setDraftInput(null);
  };

  const handleSave = async () => {
    const paise = parseAmountToPaise(amountInput, { allowZero: false });
    if (paise === null) {
      showToast('Please enter a valid positive budget amount.', 'error');
      return;
    }

    try {
      await upsertBudget.mutateAsync({ year, month, amountPaise: paise });
      if (applyAsDefault) {
        await updateSetting.mutateAsync({
          key: SETTING_KEYS.DEFAULT_MONTHLY_BUDGET_PAISE,
          value: String(paise),
        });
      }
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      showToast(
        `Budget saved for ${formatMonthYear(year, month, true)}.`,
        'success',
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save budget.',
        'error',
      );
    }
  };

  const handleClearBudget = async () => {
    try {
      await deleteBudget.mutateAsync({ year, month });
      setDraftInput('');
      showToast('Month-specific budget removed.', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to remove budget.',
        'error',
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-slate-50 dark:bg-slate-900"
    >
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Month Switcher */}
        <View className="mb-4 flex-row items-center justify-between rounded-2xl border border-slate-200 bg-white px-2 py-2 dark:border-slate-700 dark:bg-slate-800">
          <Pressable
            onPress={() => shiftMonth(-1)}
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900"
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
            {formatMonthYear(year, month)}
          </Text>
          <Pressable
            onPress={() => shiftMonth(1)}
            className="h-10 w-10 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900"
          >
            <ChevronRight size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {/* Live Preview */}
        <View className="mb-4">
          <MonthlyBudgetCard
            year={year}
            month={month}
            budgetAmountPaise={budgetInfo?.effectiveAmountPaise ?? 0}
            spentAmountPaise={monthlySummary?.expense ?? 0}
            currencySymbol={currencySymbol}
            hideAmounts={hideAmounts}
            onConfigurePress={() => undefined}
          />
        </View>

        {/* Budget Input Card */}
        <View className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <View className="flex-row items-center">
            <Target size={18} color={colors.primary} />
            <Text className="ml-2 text-sm font-bold text-slate-900 dark:text-slate-50">
              Monthly Spending Limit
            </Text>
          </View>

          <View className="mt-3 flex-row items-center rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700 dark:bg-slate-900">
            <Text className="text-2xl font-bold text-green-600 dark:text-green-400">
              {currencySymbol}
            </Text>
            <TextInput
              value={amountInput}
              onChangeText={(txt) => {
                const sanitized = txt.replace(/[^0-9.]/g, '');
                const parts = sanitized.split('.');
                if (parts.length > 2) return;
                if (parts[1] && parts[1].length > 2) return;
                setDraftInput(sanitized);
              }}
              placeholder="e.g. 15000"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              className="ml-2 flex-1 text-2xl font-bold text-slate-900 dark:text-slate-50"
            />
          </View>

          <View className="mt-4 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Use as default for other months
              </Text>
              <Text className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Applies automatically when a month has no custom budget
              </Text>
            </View>
            <Switch
              value={applyAsDefault}
              onValueChange={setApplyAsDefault}
              trackColor={{ false: '#CBD5E1', true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {settings && settings.defaultMonthlyBudgetPaise > 0 ? (
            <View className="mt-3 flex-row items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900">
              <Text className="text-xs text-slate-500 dark:text-slate-400">
                Default fallback:{' '}
                {formatCurrency(
                  settings.defaultMonthlyBudgetPaise,
                  currencySymbol,
                )}
              </Text>
              <Pressable
                onPress={() =>
                  updateSetting.mutate({
                    key: SETTING_KEYS.DEFAULT_MONTHLY_BUDGET_PAISE,
                    value: '0',
                  })
                }
              >
                <Text className="text-xs font-semibold text-red-600 dark:text-red-400">
                  Clear Default
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Pressable
            onPress={handleSave}
            disabled={upsertBudget.isPending}
            className="mt-5 items-center rounded-2xl bg-green-600 py-3.5 active:opacity-85"
          >
            <Text className="text-base font-bold text-white">
              {upsertBudget.isPending ? 'Saving...' : 'Save Monthly Budget'}
            </Text>
          </Pressable>

          {budgetInfo?.budget ? (
            <Pressable
              onPress={handleClearBudget}
              className="mt-3 flex-row items-center justify-center rounded-2xl border border-red-200 bg-red-50 py-3 dark:border-red-900 dark:bg-red-950/40"
            >
              <Trash2 size={16} color="#DC2626" />
              <Text className="ml-2 text-xs font-bold text-red-600 dark:text-red-400">
                Remove {formatMonthYear(year, month, true)} Budget
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
