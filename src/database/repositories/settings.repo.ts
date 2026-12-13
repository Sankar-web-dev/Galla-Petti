import { eq } from 'drizzle-orm';
import { db } from '../index';
import {
  budgets,
  categories,
  paymentMethods,
  settings,
  transactions,
} from '../schema';
import { resetSeedDefaults } from '../seed';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SPENDING_THRESHOLDS,
  SETTING_KEYS,
} from '@/constants/defaults';
import type { SpendingThresholds, ThemePreference } from '@/types';
import type { AccentKey } from '@/constants/colors';
import { ACCENT_PALETTES, DEFAULT_ACCENT_KEY } from '@/constants/colors';
import { spendingThresholdsSchema } from '@/validations';

export interface AppSettingsMap {
  theme: ThemePreference;
  accentColor: AccentKey;
  hideAmounts: boolean;
  currencySymbol: string;
  spendingThresholds: SpendingThresholds;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string;
  budgetWarningsEnabled: boolean;
  biometricLockEnabled: boolean;
  biometricLockTimeoutSeconds: number;
  defaultMonthlyBudgetPaise: number;
}

export async function getRawSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(settings);
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export async function getAppSettings(): Promise<AppSettingsMap> {
  const raw = await getRawSettings();

  let thresholds = DEFAULT_SPENDING_THRESHOLDS;
  try {
    const parsed = JSON.parse(raw[SETTING_KEYS.SPENDING_THRESHOLDS] ?? '');
    const validated = spendingThresholdsSchema.safeParse(parsed);
    if (validated.success) {
      thresholds = validated.data;
    }
  } catch {
    thresholds = DEFAULT_SPENDING_THRESHOLDS;
  }

  const themeVal = raw[SETTING_KEYS.THEME];
  const theme: ThemePreference =
    themeVal === 'light' || themeVal === 'dark' || themeVal === 'system'
      ? themeVal
      : 'system';

  const timeoutSec = Number(
    raw[SETTING_KEYS.BIOMETRIC_LOCK_TIMEOUT_SECONDS] ?? '60',
  );
  const defaultBudget = Number(
    raw[SETTING_KEYS.DEFAULT_MONTHLY_BUDGET_PAISE] ?? '0',
  );

  const accentVal = raw[SETTING_KEYS.ACCENT_COLOR];
  const accentColor: AccentKey = ACCENT_PALETTES.some((p) => p.key === accentVal)
    ? (accentVal as AccentKey)
    : DEFAULT_ACCENT_KEY;

  return {
    theme,
    accentColor,
    hideAmounts: raw[SETTING_KEYS.HIDE_AMOUNTS] === 'true',
    currencySymbol: raw[SETTING_KEYS.CURRENCY_SYMBOL] || '₹',
    spendingThresholds: thresholds,
    dailyReminderEnabled: raw[SETTING_KEYS.DAILY_REMINDER_ENABLED] === 'true',
    dailyReminderTime: raw[SETTING_KEYS.DAILY_REMINDER_TIME] || '20:00',
    budgetWarningsEnabled: raw[SETTING_KEYS.BUDGET_WARNINGS_ENABLED] !== 'false',
    biometricLockEnabled: raw[SETTING_KEYS.BIOMETRIC_LOCK_ENABLED] === 'true',
    biometricLockTimeoutSeconds: Number.isFinite(timeoutSec)
      ? Math.max(0, timeoutSec)
      : 60,
    defaultMonthlyBudgetPaise: Number.isFinite(defaultBudget)
      ? Math.max(0, Math.round(defaultBudget))
      : 0,
  };
}

export async function setSetting(key: string, value: string): Promise<void> {
  const now = Date.now();
  await db
    .insert(settings)
    .values({ key, value, updatedAt: now })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value, updatedAt: now },
    });
}

export async function setSettingsBatch(
  entries: { key: string; value: string }[],
): Promise<void> {
  const now = Date.now();
  await db.transaction(async (tx) => {
    for (const entry of entries) {
      await tx
        .insert(settings)
        .values({ key: entry.key, value: entry.value, updatedAt: now })
        .onConflictDoUpdate({
          target: settings.key,
          set: { value: entry.value, updatedAt: now },
        });
    }
  });
}

export async function deleteAllApplicationData(): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(transactions);
    await tx.delete(budgets);
    await tx.delete(categories);
    await tx.delete(paymentMethods);
    await tx.delete(settings);
  });
  await resetSeedDefaults();
}

export async function getSettingValue(key: string): Promise<string | null> {
  const rows = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, key))
    .limit(1);
  return rows[0]?.value ?? null;
}
