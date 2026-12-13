import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import {
  Bell,
  Check,
  ChevronRight,
  CreditCard,
  Database,
  EyeOff,
  FolderKanban,
  Info,
  Lock,
  Palette,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react-native';
import {
  DEFAULT_SPENDING_THRESHOLDS,
  SETTING_KEYS,
} from '@/constants/defaults';
import { ACCENT_PALETTES } from '@/constants/colors';
import {
  useAppSettings,
  useUpdateSetting,
  useUpdateSettingsBatch,
} from '@/hooks/use-settings';
import { useThemeColors } from '@/hooks/use-theme-colors';
import {
  authenticateBiometric,
  getBiometricCapability,
  type BiometricCapability,
} from '@/services/biometrics';
import {
  cancelDailyExpenseReminder,
  requestNotificationPermissions,
  scheduleDailyExpenseReminder,
} from '@/services/notifications';
import { useUIStore } from '@/stores/ui-store';
import type { ThemePreference } from '@/types';
import {
  formatCurrency,
  paiseToInputString,
  parseAmountToPaise,
} from '@/utils/currency';
import { spendingThresholdsSchema } from '@/validations';

const CURRENCY_OPTIONS = [
  { symbol: '₹', label: 'INR (₹)' },
  { symbol: '$', label: 'USD ($)' },
  { symbol: '€', label: 'EUR (€)' },
  { symbol: '£', label: 'GBP (£)' },
];

const TIMEOUT_OPTIONS = [
  { seconds: 0, label: 'Immediately' },
  { seconds: 30, label: '30 sec' },
  { seconds: 60, label: '1 min' },
  { seconds: 300, label: '5 min' },
];

export default function SettingsScreen() {
  const colors = useThemeColors();
  const { data: settings } = useAppSettings();
  const updateSetting = useUpdateSetting();
  const updateBatch = useUpdateSettingsBatch();
  const showToast = useUIStore((s) => s.showToast);

  const [biometricCap, setBiometricCap] = useState<BiometricCapability | null>(
    null,
  );
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [thresholdModalOpen, setThresholdModalOpen] = useState(false);
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);

  const thresholds =
    settings?.spendingThresholds ?? DEFAULT_SPENDING_THRESHOLDS;
  const [t1Input, setT1Input] = useState(
    paiseToInputString(thresholds.tier1MaxPaise),
  );
  const [t2Input, setT2Input] = useState(
    paiseToInputString(thresholds.tier2MaxPaise),
  );
  const [t3Input, setT3Input] = useState(
    paiseToInputString(thresholds.tier3MaxPaise),
  );

  useEffect(() => {
    getBiometricCapability().then(setBiometricCap);
  }, []);

  const openThresholdModal = () => {
    const current = settings?.spendingThresholds ?? DEFAULT_SPENDING_THRESHOLDS;
    setT1Input(paiseToInputString(current.tier1MaxPaise));
    setT2Input(paiseToInputString(current.tier2MaxPaise));
    setT3Input(paiseToInputString(current.tier3MaxPaise));
    setThresholdModalOpen(true);
  };

  const currencySymbol = settings?.currencySymbol ?? '₹';

  const handleThemeChange = (theme: ThemePreference) => {
    updateSetting.mutate({ key: SETTING_KEYS.THEME, value: theme });
  };

  const handleToggleDailyReminder = async (enabled: boolean) => {
    if (!enabled) {
      await cancelDailyExpenseReminder();
      await updateSetting.mutateAsync({
        key: SETTING_KEYS.DAILY_REMINDER_ENABLED,
        value: 'false',
      });
      showToast('Daily reminder disabled.', 'info');
      return;
    }

    const timeStr = settings?.dailyReminderTime ?? '20:00';
    const scheduled = await scheduleDailyExpenseReminder(timeStr);
    if (!scheduled) {
      showToast(
        'Notification permission was declined. Enable notifications in device settings.',
        'error',
      );
      return;
    }
    await updateSetting.mutateAsync({
      key: SETTING_KEYS.DAILY_REMINDER_ENABLED,
      value: 'true',
    });
    showToast(`Daily reminder set for ${timeStr}.`, 'success');
  };

  const handleReminderTimeChange = async (
    event: DateTimePickerEvent,
    selected?: Date,
  ) => {
    if (Platform.OS === 'android') {
      setTimePickerOpen(false);
    }
    if (event.type === 'set' && selected) {
      const hh = String(selected.getHours()).padStart(2, '0');
      const mm = String(selected.getMinutes()).padStart(2, '0');
      const timeStr = `${hh}:${mm}`;
      await updateSetting.mutateAsync({
        key: SETTING_KEYS.DAILY_REMINDER_TIME,
        value: timeStr,
      });
      if (settings?.dailyReminderEnabled) {
        await scheduleDailyExpenseReminder(timeStr);
      }
      showToast(`Reminder time updated to ${timeStr}.`, 'success');
    }
  };

  const handleToggleBudgetWarnings = async (enabled: boolean) => {
    if (enabled) {
      const granted = await requestNotificationPermissions();
      if (!granted) {
        showToast(
          'Notification permission is needed for budget warning alerts.',
          'error',
        );
        return;
      }
    }
    await updateSetting.mutateAsync({
      key: SETTING_KEYS.BUDGET_WARNINGS_ENABLED,
      value: enabled ? 'true' : 'false',
    });
  };

  const handleToggleBiometricLock = async (enabled: boolean) => {
    if (!enabled) {
      await updateSetting.mutateAsync({
        key: SETTING_KEYS.BIOMETRIC_LOCK_ENABLED,
        value: 'false',
      });
      showToast('Biometric app lock disabled.', 'info');
      return;
    }

    const cap = await getBiometricCapability();
    if (!cap.available || !cap.enrolled) {
      showToast(
        'Biometric authentication is unavailable or not enrolled on this device.',
        'error',
      );
      return;
    }

    const auth = await authenticateBiometric(
      'Verify biometrics to enable Galla Petti Lock',
    );
    if (!auth.success) {
      showToast(auth.error ?? 'Verification cancelled.', 'error');
      return;
    }

    await updateSetting.mutateAsync({
      key: SETTING_KEYS.BIOMETRIC_LOCK_ENABLED,
      value: 'true',
    });
    showToast('Biometric app lock enabled.', 'success');
  };

  const handleSaveThresholds = async () => {
    const p1 = parseAmountToPaise(t1Input);
    const p2 = parseAmountToPaise(t2Input);
    const p3 = parseAmountToPaise(t3Input);

    if (p1 === null || p2 === null || p3 === null) {
      showToast('Please enter valid positive threshold amounts.', 'error');
      return;
    }

    const parsed = spendingThresholdsSchema.safeParse({
      tier1MaxPaise: p1,
      tier2MaxPaise: p2,
      tier3MaxPaise: p3,
    });

    if (!parsed.success) {
      showToast(
        parsed.error.issues[0]?.message ?? 'Invalid threshold order.',
        'error',
      );
      return;
    }

    await updateSetting.mutateAsync({
      key: SETTING_KEYS.SPENDING_THRESHOLDS,
      value: JSON.stringify(parsed.data),
    });
    setThresholdModalOpen(false);
    showToast('Calendar thresholds updated!', 'success');
  };

  const reminderDateObj = (() => {
    const [h, m] = (settings?.dailyReminderTime ?? '20:00')
      .split(':')
      .map(Number);
    const d = new Date();
    d.setHours(Number.isFinite(h) ? h : 20, Number.isFinite(m) ? m : 0, 0, 0);
    return d;
  })();

  return (
    <ScrollView
      className="flex-1 bg-slate-50 px-4 pt-4 dark:bg-slate-900"
      contentContainerStyle={{ paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Appearance */}
      <SectionTitle title="Appearance" />
      <View className="mb-5 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <View className="flex-row items-center mb-3">
          <Palette size={18} color={colors.primary} />
          <Text className="ml-2.5 text-sm font-bold text-slate-900 dark:text-slate-50">
            Theme Mode
          </Text>
        </View>
        <View className="flex-row gap-2">
          {(['light', 'dark', 'system'] as const).map((mode) => {
            const active = (settings?.theme ?? 'system') === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => handleThemeChange(mode)}
                className={`flex-1 items-center rounded-xl py-2.5 ${
                  active
                    ? 'bg-green-600'
                    : 'bg-slate-100 dark:bg-slate-700'
                }`}
              >
                <Text
                  className={`text-xs font-bold capitalize ${
                    active
                      ? 'text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {mode}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="my-4 h-px bg-slate-100 dark:bg-slate-700" />

        <View className="flex-row items-center mb-3">
          <Palette size={18} color={colors.primary} />
          <Text className="ml-2.5 text-sm font-bold text-slate-900 dark:text-slate-50">
            App Color
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-3">
          {ACCENT_PALETTES.map((p) => {
            const active = (settings?.accentColor ?? 'green') === p.key;
            return (
              <Pressable
                key={p.key}
                onPress={() =>
                  updateSetting.mutate({
                    key: SETTING_KEYS.ACCENT_COLOR,
                    value: p.key,
                  })
                }
                accessibilityLabel={`${p.label} theme`}
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  active ? 'border-2 border-slate-900 dark:border-slate-50' : ''
                }`}
                style={{ backgroundColor: p.swatch }}
              >
                {active ? <Check size={18} color="#FFFFFF" /> : null}
              </Pressable>
            );
          })}
        </View>

        <View className="my-4 h-px bg-slate-100 dark:bg-slate-700" />

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-3">
            <EyeOff size={18} color={colors.textSecondary} />
            <View className="ml-2.5 flex-1">
              <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Hide Financial Amounts
              </Text>
              <Text className="text-xs text-slate-500 dark:text-slate-400">
                Mask balances and totals across screens
              </Text>
            </View>
          </View>
          <Switch
            value={settings?.hideAmounts ?? false}
            onValueChange={(val) =>
              updateSetting.mutate({
                key: SETTING_KEYS.HIDE_AMOUNTS,
                value: val ? 'true' : 'false',
              })
            }
            trackColor={{ false: '#CBD5E1', true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* General */}
      <SectionTitle title="General" />
      <View className="mb-5 overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <NavRow
          icon={<Text className="text-base font-bold text-green-600">{currencySymbol}</Text>}
          title="Currency Display"
          subtitle={`Currently ${currencySymbol} (${
            currencySymbol === '₹' ? 'INR default' : 'Custom'
          })`}
          onPress={() => setCurrencyModalOpen(true)}
        />
        <Divider />
        <NavRow
          icon={<Target size={18} color={colors.primary} />}
          title="Monthly Budget"
          subtitle="Configure spending limit & daily allowance"
          onPress={() => router.push('/settings/budget')}
        />
        <Divider />
        <NavRow
          icon={<FolderKanban size={18} color="#2563EB" />}
          title="Manage Categories"
          subtitle="Create, edit, or archive income & expense categories"
          onPress={() => router.push('/settings/categories')}
        />
        <Divider />
        <NavRow
          icon={<CreditCard size={18} color="#9333EA" />}
          title="Payment Methods"
          subtitle="Add or manage UPI, cards, cash & custom labels"
          onPress={() => router.push('/settings/payment-methods')}
        />
        <Divider />
        <NavRow
          icon={<SlidersHorizontal size={18} color="#F59E0B" />}
          title="Calendar Spending Thresholds"
          subtitle={`Low ≤ ${formatCurrency(
            thresholds.tier1MaxPaise,
            currencySymbol,
          )} • Med ≤ ${formatCurrency(
            thresholds.tier2MaxPaise,
            currencySymbol,
          )} • High ≤ ${formatCurrency(
            thresholds.tier3MaxPaise,
            currencySymbol,
          )}`}
          onPress={openThresholdModal}
        />
      </View>

      {/* Notifications */}
      <SectionTitle title="Notifications" />
      <View className="mb-5 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-3">
            <Bell size={18} color={colors.primary} />
            <View className="ml-2.5 flex-1">
              <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Daily Expense Reminder
              </Text>
              <Text className="text-xs text-slate-500 dark:text-slate-400">
                Local notification reminder every day
              </Text>
            </View>
          </View>
          <Switch
            value={settings?.dailyReminderEnabled ?? false}
            onValueChange={handleToggleDailyReminder}
            trackColor={{ false: '#CBD5E1', true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View className="my-3.5 h-px bg-slate-100 dark:bg-slate-700" />

        <Pressable
          onPress={() => setTimePickerOpen(true)}
          className="flex-row items-center justify-between py-1"
        >
          <Text className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Reminder Time
          </Text>
          <View className="rounded-xl bg-slate-100 px-3 py-1.5 dark:bg-slate-700">
            <Text className="text-xs font-bold text-slate-900 dark:text-slate-50">
              {settings?.dailyReminderTime ?? '20:00'}
            </Text>
          </View>
        </Pressable>

        {timePickerOpen ? (
          <DateTimePicker
            value={reminderDateObj}
            mode="time"
            is24Hour
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleReminderTimeChange}
          />
        ) : null}

        <View className="my-3.5 h-px bg-slate-100 dark:bg-slate-700" />

        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Monthly Budget Warnings
            </Text>
            <Text className="text-xs text-slate-500 dark:text-slate-400">
              Notify when spending reaches 80% or exceeds 100%
            </Text>
          </View>
          <Switch
            value={settings?.budgetWarningsEnabled ?? true}
            onValueChange={handleToggleBudgetWarnings}
            trackColor={{ false: '#CBD5E1', true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Security */}
      <SectionTitle title="Security" />
      <View className="mb-5 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-3">
            <Lock size={18} color={colors.primary} />
            <View className="ml-2.5 flex-1">
              <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Biometric App Lock
              </Text>
              <Text className="text-xs text-slate-500 dark:text-slate-400">
                {biometricCap && (!biometricCap.available || !biometricCap.enrolled)
                  ? 'Unavailable or not enrolled on this device'
                  : biometricCap?.label ?? 'Checking biometric support...'}
              </Text>
            </View>
          </View>
          <Switch
            value={settings?.biometricLockEnabled ?? false}
            onValueChange={handleToggleBiometricLock}
            trackColor={{ false: '#CBD5E1', true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {settings?.biometricLockEnabled ? (
          <>
            <View className="my-3.5 h-px bg-slate-100 dark:bg-slate-700" />
            <Text className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Lock After Returning From Background
            </Text>
            <View className="flex-row gap-2">
              {TIMEOUT_OPTIONS.map((opt) => {
                const active =
                  settings.biometricLockTimeoutSeconds === opt.seconds;
                return (
                  <Pressable
                    key={opt.seconds}
                    onPress={() =>
                      updateSetting.mutate({
                        key: SETTING_KEYS.BIOMETRIC_LOCK_TIMEOUT_SECONDS,
                        value: String(opt.seconds),
                      })
                    }
                    className={`flex-1 items-center rounded-xl py-2 ${
                      active
                        ? 'bg-green-600'
                        : 'bg-slate-100 dark:bg-slate-700'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        active
                          ? 'text-white'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        <View className="mt-3.5 flex-row items-start rounded-2xl bg-slate-50 p-3 dark:bg-slate-900">
          <Info size={15} color="#64748B" />
          <Text className="ml-2 flex-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400">
            Biometric app lock restricts access to the Galla Petti UI when opening
            or resuming the app. It is an application lock, not full-disk
            SQLite database encryption.
          </Text>
        </View>
      </View>

      {/* Data Management */}
      <SectionTitle title="Data Management" />
      <View className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <NavRow
          icon={<Database size={18} color={colors.primary} />}
          title="Backup, Export & Reset"
          subtitle="Export CSV, JSON backups, restore, or clear data"
          onPress={() => router.push('/settings/backup')}
        />
      </View>

      <Text className="mt-3 px-2 text-center text-[11px] leading-4 text-slate-400 dark:text-slate-500">
        All Galla Petti records are stored locally on your device. Uninstalling the
        application may permanently delete your financial history unless you
        export a JSON backup first.
      </Text>

      {/* Currency Modal */}
      <Modal
        visible={currencyModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCurrencyModalOpen(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-6">
          <View className="w-full max-w-sm rounded-3xl bg-white p-5 dark:bg-slate-800">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
                Currency Display
              </Text>
              <Pressable onPress={() => setCurrencyModalOpen(false)}>
                <X size={20} color="#64748B" />
              </Pressable>
            </View>
            <View className="gap-2">
              {CURRENCY_OPTIONS.map((opt) => {
                const active = currencySymbol === opt.symbol;
                return (
                  <Pressable
                    key={opt.symbol}
                    onPress={() => {
                      updateSetting.mutate({
                        key: SETTING_KEYS.CURRENCY_SYMBOL,
                        value: opt.symbol,
                      });
                      setCurrencyModalOpen(false);
                    }}
                    className={`rounded-2xl px-4 py-3 ${
                      active
                        ? 'border border-green-600 bg-green-50 dark:bg-green-950/60'
                        : 'bg-slate-50 dark:bg-slate-900'
                    }`}
                  >
                    <Text
                      className={`text-sm font-bold ${
                        active
                          ? 'text-green-700 dark:text-green-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      {/* Thresholds Modal */}
      <Modal
        visible={thresholdModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setThresholdModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="rounded-t-3xl bg-white p-5 pb-8 dark:bg-slate-800">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
                Calendar Spending Thresholds
              </Text>
              <Pressable onPress={() => setThresholdModalOpen(false)}>
                <X size={20} color="#64748B" />
              </Pressable>
            </View>
            <Text className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Customise daily spending boundaries (in {currencySymbol}) for
              Blue, Yellow, Orange, and Red calendar cells.
            </Text>

            <ThresholdField
              label="Blue tier upper limit (₹0.01 – Limit)"
              value={t1Input}
              onChangeText={setT1Input}
              symbol={currencySymbol}
            />
            <ThresholdField
              label="Yellow tier upper limit"
              value={t2Input}
              onChangeText={setT2Input}
              symbol={currencySymbol}
            />
            <ThresholdField
              label="Orange tier upper limit (Above this = Red)"
              value={t3Input}
              onChangeText={setT3Input}
              symbol={currencySymbol}
            />

            <View className="mt-4 flex-row gap-3">
              <Pressable
                onPress={async () => {
                  await updateBatch.mutateAsync([
                    {
                      key: SETTING_KEYS.SPENDING_THRESHOLDS,
                      value: JSON.stringify(DEFAULT_SPENDING_THRESHOLDS),
                    },
                  ]);
                  setThresholdModalOpen(false);
                  showToast('Thresholds reset to defaults.', 'info');
                }}
                className="flex-1 items-center rounded-2xl bg-slate-100 py-3.5 dark:bg-slate-700"
              >
                <Text className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Reset Defaults
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSaveThresholds}
                className="flex-1 items-center rounded-2xl bg-green-600 py-3.5"
              >
                <Text className="text-sm font-bold text-white">Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <Text className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
      {title}
    </Text>
  );
}

function Divider() {
  return <View className="mx-4 h-px bg-slate-100 dark:bg-slate-700" />;
}

function NavRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center px-4 py-3.5 active:bg-slate-50 dark:active:bg-slate-700/40"
    >
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900">
        {icon}
      </View>
      <View className="ml-3 flex-1 pr-2">
        <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          {title}
        </Text>
        <Text className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={18} color="#94A3B8" />
    </Pressable>
  );
}

function ThresholdField({
  label,
  value,
  onChangeText,
  symbol,
}: {
  label: string;
  value: string;
  onChangeText: (val: string) => void;
  symbol: string;
}) {
  return (
    <View className="mb-3">
      <Text className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </Text>
      <View className="flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
        <Text className="text-sm font-bold text-slate-500">{symbol}</Text>
        <TextInput
          value={value}
          onChangeText={(txt) => onChangeText(txt.replace(/[^0-9.]/g, ''))}
          keyboardType="decimal-pad"
          className="ml-2 flex-1 text-sm font-bold text-slate-900 dark:text-slate-50"
        />
      </View>
    </View>
  );
}
