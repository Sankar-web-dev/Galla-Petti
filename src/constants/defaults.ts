import type { SpendingThresholds, TransactionType } from '@/types';

export const DEFAULT_CURRENCY_CODE = 'INR';
export const DEFAULT_CURRENCY_SYMBOL = '₹';

export const DEFAULT_SPENDING_THRESHOLDS: SpendingThresholds = {
  tier1MaxPaise: 20000, // ₹200.00
  tier2MaxPaise: 50000, // ₹500.00
  tier3MaxPaise: 100000, // ₹1,000.00
};

export const SETTING_KEYS = {
  THEME: 'theme',
  ACCENT_COLOR: 'accent_color',
  HIDE_AMOUNTS: 'hide_amounts',
  CURRENCY_SYMBOL: 'currency_symbol',
  SPENDING_THRESHOLDS: 'spending_thresholds',
  DAILY_REMINDER_ENABLED: 'daily_reminder_enabled',
  DAILY_REMINDER_TIME: 'daily_reminder_time', // HH:MM
  BUDGET_WARNINGS_ENABLED: 'budget_warnings_enabled',
  BIOMETRIC_LOCK_ENABLED: 'biometric_lock_enabled',
  BIOMETRIC_LOCK_TIMEOUT_SECONDS: 'biometric_lock_timeout_seconds',
  DEFAULT_MONTHLY_BUDGET_PAISE: 'default_monthly_budget_paise',
  SEED_VERSION: 'seed_version',
} as const;

export const DEFAULT_SETTINGS: Record<string, string> = {
  [SETTING_KEYS.THEME]: 'system',
  [SETTING_KEYS.ACCENT_COLOR]: 'green',
  [SETTING_KEYS.HIDE_AMOUNTS]: 'false',
  [SETTING_KEYS.CURRENCY_SYMBOL]: DEFAULT_CURRENCY_SYMBOL,
  [SETTING_KEYS.SPENDING_THRESHOLDS]: JSON.stringify(DEFAULT_SPENDING_THRESHOLDS),
  [SETTING_KEYS.DAILY_REMINDER_ENABLED]: 'false',
  [SETTING_KEYS.DAILY_REMINDER_TIME]: '20:00',
  [SETTING_KEYS.BUDGET_WARNINGS_ENABLED]: 'true',
  [SETTING_KEYS.BIOMETRIC_LOCK_ENABLED]: 'false',
  [SETTING_KEYS.BIOMETRIC_LOCK_TIMEOUT_SECONDS]: '60',
  [SETTING_KEYS.DEFAULT_MONTHLY_BUDGET_PAISE]: '0',
};

export interface DefaultCategorySeed {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  // Expense categories
  { id: 'cat_exp_food', name: 'Food', type: 'expense', icon: 'Utensils', color: '#EA580C' },
  { id: 'cat_exp_travel', name: 'Travel', type: 'expense', icon: 'Car', color: '#2563EB' },
  { id: 'cat_exp_shopping', name: 'Shopping', type: 'expense', icon: 'ShoppingBag', color: '#DB2777' },
  { id: 'cat_exp_entertainment', name: 'Entertainment', type: 'expense', icon: 'Film', color: '#9333EA' },
  { id: 'cat_exp_education', name: 'Education', type: 'expense', icon: 'GraduationCap', color: '#4F46E5' },
  { id: 'cat_exp_health', name: 'Health', type: 'expense', icon: 'HeartPulse', color: '#DC2626' },
  { id: 'cat_exp_family', name: 'Family', type: 'expense', icon: 'Users', color: '#0891B2' },
  { id: 'cat_exp_bills', name: 'Bills', type: 'expense', icon: 'Receipt', color: '#D97706' },
  { id: 'cat_exp_recharge', name: 'Recharge', type: 'expense', icon: 'Smartphone', color: '#0D9488' },
  { id: 'cat_exp_rent', name: 'Rent', type: 'expense', icon: 'Home', color: '#65A30D' },
  { id: 'cat_exp_groceries', name: 'Groceries', type: 'expense', icon: 'ShoppingCart', color: '#16A34A' },
  { id: 'cat_exp_personal_care', name: 'Personal Care', type: 'expense', icon: 'Sparkles', color: '#EC4899' },
  { id: 'cat_exp_other', name: 'Other', type: 'expense', icon: 'CircleEllipsis', color: '#64748B' },

  // Income categories
  { id: 'cat_inc_salary', name: 'Salary', type: 'income', icon: 'Briefcase', color: '#16A34A' },
  { id: 'cat_inc_freelance', name: 'Freelance', type: 'income', icon: 'Laptop', color: '#0891B2' },
  { id: 'cat_inc_business', name: 'Business', type: 'income', icon: 'Building2', color: '#2563EB' },
  { id: 'cat_inc_gift', name: 'Gift', type: 'income', icon: 'Gift', color: '#DB2777' },
  { id: 'cat_inc_bonus', name: 'Bonus', type: 'income', icon: 'Award', color: '#D97706' },
  { id: 'cat_inc_refund', name: 'Refund', type: 'income', icon: 'RotateCcw', color: '#0D9488' },
  { id: 'cat_inc_other', name: 'Other', type: 'income', icon: 'CircleEllipsis', color: '#64748B' },
];

export interface DefaultPaymentMethodSeed {
  id: string;
  name: string;
  icon: string;
}

export const DEFAULT_PAYMENT_METHODS: DefaultPaymentMethodSeed[] = [
  { id: 'pm_cash', name: 'Cash', icon: 'Banknote' },
  { id: 'pm_upi', name: 'UPI', icon: 'QrCode' },
  { id: 'pm_debit_card', name: 'Debit Card', icon: 'CreditCard' },
  { id: 'pm_credit_card', name: 'Credit Card', icon: 'WalletCards' },
  { id: 'pm_bank_transfer', name: 'Bank Transfer', icon: 'Landmark' },
  { id: 'pm_other', name: 'Other', icon: 'Wallet' },
];

export const AVAILABLE_CATEGORY_ICONS = [
  'Utensils',
  'Car',
  'ShoppingBag',
  'Film',
  'GraduationCap',
  'HeartPulse',
  'Users',
  'Receipt',
  'Smartphone',
  'Home',
  'ShoppingCart',
  'Sparkles',
  'Coffee',
  'Plane',
  'BookOpen',
  'Dumbbell',
  'Briefcase',
  'Laptop',
  'Building2',
  'Gift',
  'Award',
  'RotateCcw',
  'Coins',
  'CircleEllipsis',
] as const;

export const AVAILABLE_PAYMENT_ICONS = [
  'Banknote',
  'QrCode',
  'CreditCard',
  'WalletCards',
  'Landmark',
  'Wallet',
  'Smartphone',
  'Coins',
] as const;
