export type TransactionType = 'income' | 'expense';

export type ThemePreference = 'light' | 'dark' | 'system';

export type CalendarViewMode = 'expense' | 'income' | 'net';

export type DateFilterPreset = 'all' | 'today' | 'week' | 'month' | 'custom';

export type TransactionSortOption =
  | 'newest'
  | 'oldest'
  | 'highest'
  | 'lowest';


export interface SpendingThresholds {
  tier1MaxPaise: number; // default 20000 (₹200)
  tier2MaxPaise: number; // default 50000 (₹500)
  tier3MaxPaise: number; // default 100000 (₹1,000)
}

export type SpendingLevel =
  | 'none'
  | 'tier1'
  | 'tier2'
  | 'tier3'
  | 'tier4'
  | 'future'
  | 'outside';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: boolean;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
  isArchived: boolean;
  createdAt: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // integer paise
  title: string;
  categoryId: string;
  paymentMethodId: string;
  note: string | null;
  transactionDate: string; // YYYY-MM-DD local date
  createdAt: number;
  updatedAt: number;
}

export interface TransactionWithDetails extends Transaction {
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  paymentMethodName: string;
  paymentMethodIcon: string;
}

export interface Budget {
  id: string;
  month: number; // 1-12
  year: number;
  amount: number; // integer paise
  createdAt: number;
  updatedAt: number;
}

export interface DailyTotal {
  date: string; // YYYY-MM-DD
  income: number; // paise
  expense: number; // paise
  net: number; // paise
  count: number;
}

export interface BalanceSummary {
  totalIncome: number;
  totalExpense: number;
  availableBalance: number;
}

export interface MonthlyTotals {
  income: number;
  expense: number;
  netSavings: number;
}

export interface BudgetProgress {
  budgetAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentageConsumed: number;
  isWarning80: boolean;
  isExceeded: boolean;
}

export interface CalendarDayCell {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface BackupPayloadV1 {
  version: 1;
  app: 'Spendly';
  exportedAt: string;
  data: {
    categories: Category[];
    paymentMethods: PaymentMethod[];
    transactions: Transaction[];
    budgets: Budget[];
    settings: { key: string; value: string; updatedAt: number }[];
  };
}
