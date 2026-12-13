import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Haptics from 'expo-haptics';
import { Calendar, Check, Plus, Trash2, X } from 'lucide-react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { CATEGORY_COLOR_PALETTE } from '@/constants/colors';
import { AVAILABLE_CATEGORY_ICONS } from '@/constants/defaults';
import { useCategories, useCreateCategory } from '@/hooks/use-categories';
import { usePaymentMethods } from '@/hooks/use-payment-methods';
import { useAppSettings } from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import type { TransactionType, TransactionWithDetails } from '@/types';
import { paiseToInputString, parseAmountToPaise } from '@/utils/currency';
import {
  addDays,
  formatDate,
  getLocalDate,
  localDateToDate,
} from '@/utils/date';
import {
  categoryFormSchema,
  transactionFormSchema,
  type CategoryFormValues,
  type TransactionFormValues,
} from '@/validations';
import { DynamicIcon } from '@/components/ui/DynamicIcon';

interface TransactionFormProps {
  mode: 'create' | 'edit';
  initialType?: TransactionType;
  initialDate?: string;
  initialTransaction?: TransactionWithDetails | null;
  onSubmitValues: (payload: {
    type: TransactionType;
    amount: number;
    title: string;
    categoryId: string;
    paymentMethodId: string;
    transactionDate: string;
    note: string;
  }) => Promise<void>;
  onDeletePress?: () => void;
}

export function TransactionForm({
  mode,
  initialType = 'expense',
  initialDate,
  initialTransaction,
  onSubmitValues,
  onDeletePress,
}: TransactionFormProps) {
  const colors = useThemeColors();
  const { data: settings } = useAppSettings();
  const currencySymbol = settings?.currencySymbol ?? '₹';

  const { data: allCategories = [] } = useCategories();
  const { data: paymentMethods = [] } = usePaymentMethods();
  const createCategoryMutation = useCreateCategory();

  const todayStr = getLocalDate();
  const yesterdayStr = addDays(todayStr, -1);

  const defaultValues: TransactionFormValues = useMemo(
    () => ({
      type: initialTransaction?.type ?? initialType,
      amountInput: initialTransaction
        ? paiseToInputString(initialTransaction.amount)
        : '',
      title: initialTransaction?.title ?? '',
      categoryId: initialTransaction?.categoryId ?? '',
      paymentMethodId: initialTransaction?.paymentMethodId ?? '',
      transactionDate:
        initialTransaction?.transactionDate ?? initialDate ?? todayStr,
      note: initialTransaction?.note ?? '',
    }),
    [initialTransaction, initialType, initialDate, todayStr],
  );

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema) as never,
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const currentType = useWatch({ control, name: 'type' });
  const currentCategoryId = useWatch({ control, name: 'categoryId' });
  const currentPmId = useWatch({ control, name: 'paymentMethodId' });
  const currentDateStr = useWatch({ control, name: 'transactionDate' });

  const filteredCategories = useMemo(
    () => allCategories.filter((c) => c.type === currentType),
    [allCategories, currentType],
  );

  // Auto-select valid default category & payment method when empty or type changes
  useEffect(() => {
    if (filteredCategories.length > 0) {
      const stillValid = filteredCategories.some(
        (c) => c.id === currentCategoryId,
      );
      if (!stillValid) {
        setValue('categoryId', filteredCategories[0].id, {
          shouldValidate: true,
        });
      }
    }
  }, [filteredCategories, currentCategoryId, setValue]);

  useEffect(() => {
    if (paymentMethods.length > 0 && !currentPmId) {
      const upiOrFirst =
        paymentMethods.find((p) => p.name.toLowerCase() === 'upi') ??
        paymentMethods[0];
      setValue('paymentMethodId', upiOrFirst.id, { shouldValidate: true });
    }
  }, [paymentMethods, currentPmId, setValue]);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customCatModalOpen, setCustomCatModalOpen] = useState(false);
  const submitGuardRef = useRef(false);
  const saveScale = useSharedValue(1);

  const saveButtonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
  }));

  const handleDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'set' && selected) {
      setValue('transactionDate', getLocalDate(selected), {
        shouldValidate: true,
      });
    }
  };

  const onFormValid = async (values: TransactionFormValues) => {
    if (submitGuardRef.current) return;
    const paise = parseAmountToPaise(values.amountInput);
    if (!paise) return;

    submitGuardRef.current = true;
    try {
      saveScale.value = withSequence(
        withTiming(0.96, { duration: 80 }),
        withTiming(1, { duration: 120 }),
      );
      await onSubmitValues({
        type: values.type,
        amount: paise,
        title: values.title.trim(),
        categoryId: values.categoryId,
        paymentMethodId: values.paymentMethodId,
        transactionDate: values.transactionDate,
        note: values.note ?? '',
      });
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
    } finally {
      submitGuardRef.current = false;
    }
  };

  // Custom Category inline modal form
  const customCatForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema) as never,
    defaultValues: {
      name: '',
      type: currentType,
      icon: 'Utensils',
      color: CATEGORY_COLOR_PALETTE[0],
    },
  });

  useEffect(() => {
    if (customCatModalOpen) {
      customCatForm.reset({
        name: '',
        type: currentType,
        icon: currentType === 'income' ? 'Briefcase' : 'Utensils',
        color:
          currentType === 'income'
            ? CATEGORY_COLOR_PALETTE[0]
            : CATEGORY_COLOR_PALETTE[1],
      });
    }
  }, [customCatModalOpen, currentType, customCatForm]);

  const handleCreateCustomCategory = async (values: CategoryFormValues) => {
    const created = await createCategoryMutation.mutateAsync({
      name: values.name,
      type: currentType,
      icon: values.icon,
      color: values.color,
    });
    setValue('categoryId', created.id, { shouldValidate: true });
    setCustomCatModalOpen(false);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
    >
      <ScrollView
        className="flex-1 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Transaction Type Switcher */}
        <Controller
          control={control}
          name="type"
          render={({ field: { value, onChange } }) => (
            <View className="mb-4 flex-row rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
              {(['expense', 'income'] as const).map((itemType) => {
                const active = value === itemType;
                const activeBg =
                  itemType === 'expense' ? 'bg-red-600' : 'bg-green-600';
                return (
                  <Pressable
                    key={itemType}
                    onPress={() => onChange(itemType)}
                    className={`flex-1 items-center rounded-xl py-3 ${
                      active ? activeBg : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-sm font-bold capitalize ${
                        active
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {itemType}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />

        {/* Amount Input Card */}
        <View className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Amount
          </Text>
          <View className="mt-2 flex-row items-center">
            <Text
              className={`text-3xl font-bold ${
                currentType === 'income'
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {currencySymbol}
            </Text>
            <Controller
              control={control}
              name="amountInput"
              render={({ field: { value, onChange, onBlur } }) => (
                <TextInput
                  value={value}
                  onChangeText={(txt) => {
                    const sanitized = txt.replace(/[^0-9.]/g, '');
                    const parts = sanitized.split('.');
                    if (parts.length > 2) return;
                    if (parts[1] && parts[1].length > 2) return;
                    onChange(sanitized);
                  }}
                  onBlur={onBlur}
                  placeholder="0.00"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  className="ml-2 flex-1 text-3xl font-bold text-slate-900 dark:text-slate-50"
                />
              )}
            />
          </View>
          {errors.amountInput ? (
            <Text className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.amountInput.message}
            </Text>
          ) : null}
        </View>

        {/* Title */}
        <View className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Title
          </Text>
          <Controller
            control={control}
            name="title"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={
                  currentType === 'income'
                    ? 'e.g., Monthly Salary, Freelance Invoice'
                    : 'e.g., Lunch, Metro Ticket, Groceries'
                }
                placeholderTextColor={colors.textSecondary}
                maxLength={80}
                className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
              />
            )}
          />
          {errors.title ? (
            <Text className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.title.message}
            </Text>
          ) : null}
        </View>

        {/* Category Selector */}
        <View className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Category
            </Text>
            <Pressable
              onPress={() => setCustomCatModalOpen(true)}
              className="flex-row items-center rounded-full bg-green-100 px-3 py-1.5 active:opacity-80 dark:bg-green-950"
            >
              <Plus size={14} color={colors.primary} />
              <Text className="ml-1 text-xs font-semibold text-green-700 dark:text-green-400">
                Custom
              </Text>
            </Pressable>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {filteredCategories.map((cat) => {
              const selected = cat.id === currentCategoryId;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() =>
                    setValue('categoryId', cat.id, { shouldValidate: true })
                  }
                  className={`flex-row items-center rounded-xl border px-3 py-2 ${
                    selected
                      ? 'border-green-600 bg-green-50 dark:border-green-500 dark:bg-green-950/60'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <View
                    className="mr-2 h-6 w-6 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${cat.color}22` }}
                  >
                    <DynamicIcon name={cat.icon} size={14} color={cat.color} />
                  </View>
                  <Text
                    className={`text-xs font-semibold ${
                      selected
                        ? 'text-green-800 dark:text-green-300'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {errors.categoryId ? (
            <Text className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.categoryId.message}
            </Text>
          ) : null}
        </View>

        {/* Payment Method Selector */}
        <View className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <Text className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Payment Method
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {paymentMethods.map((pm) => {
              const selected = pm.id === currentPmId;
              return (
                <Pressable
                  key={pm.id}
                  onPress={() =>
                    setValue('paymentMethodId', pm.id, { shouldValidate: true })
                  }
                  className={`flex-row items-center rounded-xl border px-3 py-2 ${
                    selected
                      ? 'border-green-600 bg-green-50 dark:border-green-500 dark:bg-green-950/60'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <DynamicIcon
                    name={pm.icon}
                    size={15}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    className={`ml-2 text-xs font-semibold ${
                      selected
                        ? 'text-green-800 dark:text-green-300'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {pm.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {errors.paymentMethodId ? (
            <Text className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.paymentMethodId.message}
            </Text>
          ) : null}
        </View>

        {/* Date Picker */}
        <View className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <Text className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Transaction Date
          </Text>
          <View className="flex-row items-center justify-between gap-2">
            <Pressable
              onPress={() => setShowDatePicker(true)}
              className="flex-1 flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700 dark:bg-slate-900"
            >
              <Calendar size={18} color={colors.primary} />
              <Text className="ml-2.5 text-sm font-semibold text-slate-900 dark:text-slate-50">
                {formatDate(currentDateStr, 'full')}
              </Text>
            </Pressable>
          </View>
          <View className="mt-2.5 flex-row gap-2">
            <Pressable
              onPress={() =>
                setValue('transactionDate', todayStr, { shouldValidate: true })
              }
              className={`rounded-lg px-3 py-1.5 ${
                currentDateStr === todayStr
                  ? 'bg-green-600'
                  : 'bg-slate-100 dark:bg-slate-700'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  currentDateStr === todayStr
                    ? 'text-white'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                Today
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                setValue('transactionDate', yesterdayStr, {
                  shouldValidate: true,
                })
              }
              className={`rounded-lg px-3 py-1.5 ${
                currentDateStr === yesterdayStr
                  ? 'bg-green-600'
                  : 'bg-slate-100 dark:bg-slate-700'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  currentDateStr === yesterdayStr
                    ? 'text-white'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                Yesterday
              </Text>
            </Pressable>
          </View>
          {showDatePicker ? (
            <DateTimePicker
              value={localDateToDate(currentDateStr)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
            />
          ) : null}
          {errors.transactionDate ? (
            <Text className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.transactionDate.message}
            </Text>
          ) : null}
        </View>

        {/* Optional Notes */}
        <View className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Notes (Optional)
          </Text>
          <Controller
            control={control}
            name="note"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Add any extra details..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={3}
                maxLength={300}
                textAlignVertical="top"
                className="mt-2 min-h-[76px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
              />
            )}
          />
          {errors.note ? (
            <Text className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.note.message}
            </Text>
          ) : null}
        </View>

        {/* Save Button */}
        <Animated.View style={saveButtonAnimatedStyle}>
          <Pressable
            onPress={() => void handleSubmit(onFormValid)()}
            disabled={isSubmitting}
            className={`flex-row items-center justify-center rounded-2xl py-4 active:opacity-85 ${
              isSubmitting ? 'bg-green-600/60' : 'bg-green-600'
            }`}
          >
            <Check size={20} color="#FFFFFF" />
            <Text className="ml-2 text-base font-bold text-white">
              {isSubmitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Save Transaction'
                  : 'Update Transaction'}
            </Text>
          </Pressable>
        </Animated.View>

        {mode === 'edit' && onDeletePress ? (
          <Pressable
            onPress={onDeletePress}
            className="mt-3 flex-row items-center justify-center rounded-2xl border border-red-200 bg-red-50 py-3.5 active:opacity-80 dark:border-red-900/60 dark:bg-red-950/40"
          >
            <Trash2 size={18} color="#DC2626" />
            <Text className="ml-2 text-sm font-bold text-red-600 dark:text-red-400">
              Delete Transaction
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      {/* Inline Custom Category Creation Modal */}
      <Modal
        visible={customCatModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCustomCatModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="rounded-t-3xl bg-white p-5 pb-8 dark:bg-slate-800">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
                New {currentType === 'income' ? 'Income' : 'Expense'} Category
              </Text>
              <Pressable
                onPress={() => setCustomCatModalOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700"
              >
                <X size={18} color="#64748B" />
              </Pressable>
            </View>

            <Text className="mb-1.5 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              Name
            </Text>
            <Controller
              control={customCatForm.control}
              name="name"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  placeholder="e.g., Subscriptions, Pet Care"
                  placeholderTextColor={colors.textSecondary}
                  maxLength={32}
                  className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              )}
            />
            {customCatForm.formState.errors.name ? (
              <Text className="mb-3 text-xs text-red-600">
                {customCatForm.formState.errors.name.message}
              </Text>
            ) : null}

            <Text className="mb-2 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              Colour
            </Text>
            <Controller
              control={customCatForm.control}
              name="color"
              render={({ field: { value, onChange } }) => (
                <View className="mb-4 flex-row flex-wrap gap-2.5">
                  {CATEGORY_COLOR_PALETTE.map((hex) => (
                    <Pressable
                      key={hex}
                      onPress={() => onChange(hex)}
                      style={{ backgroundColor: hex }}
                      className={`h-8 w-8 items-center justify-center rounded-full ${
                        value === hex ? 'border-2 border-slate-900 dark:border-white' : ''
                      }`}
                    >
                      {value === hex ? (
                        <Check size={14} color="#FFFFFF" />
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              )}
            />

            <Text className="mb-2 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              Icon
            </Text>
            <Controller
              control={customCatForm.control}
              name="icon"
              render={({ field: { value, onChange } }) => (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="mb-5"
                >
                  <View className="flex-row gap-2">
                    {AVAILABLE_CATEGORY_ICONS.map((iconName) => {
                      const active = value === iconName;
                      return (
                        <Pressable
                          key={iconName}
                          onPress={() => onChange(iconName)}
                          className={`h-11 w-11 items-center justify-center rounded-xl border ${
                            active
                              ? 'border-green-600 bg-green-50 dark:bg-green-950'
                              : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
                          }`}
                        >
                          <DynamicIcon
                            name={iconName}
                            size={20}
                            color={
                              active ? colors.primary : colors.textSecondary
                            }
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              )}
            />

            <Pressable
              onPress={() =>
                void customCatForm.handleSubmit(handleCreateCustomCategory)()
              }
              disabled={createCategoryMutation.isPending}
              className="items-center rounded-2xl bg-green-600 py-3.5 active:opacity-85"
            >
              <Text className="text-base font-bold text-white">
                {createCategoryMutation.isPending
                  ? 'Creating...'
                  : 'Create Category'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
