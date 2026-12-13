import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getBudgetForMonth } from '@/database/repositories/budgets.repo';
import { getAppSettings } from '@/database/repositories/settings.repo';
import {
  createTransaction,
  deleteTransaction,
  getAllTimeBalance,
  getDailyTotalsForMonth,
  getMonthlySummary,
  getTransactionById,
  getTransactions,
  updateTransaction,
  type CreateTransactionInput,
  type TransactionFilterParams,
  type UpdateTransactionInput,
} from '@/database/repositories/transactions.repo';
import { triggerBudgetWarningNotification } from '@/services/notifications';
import { useUIStore } from '@/stores/ui-store';
import { calculateBudgetProgress } from '@/utils/calculations';
import { formatCurrency } from '@/utils/currency';
import { formatMonthYear, parseLocalDateParts } from '@/utils/date';
import { QUERY_KEYS, invalidateAllFinancialQueries } from './query-keys';

async function checkAndNotifyBudgetWarning(transactionDate: string) {
  try {
    const appSettings = await getAppSettings();
    if (!appSettings.budgetWarningsEnabled) return;

    const { year, month } = parseLocalDateParts(transactionDate);
    const [budgetInfo, monthlySummary] = await Promise.all([
      getBudgetForMonth(year, month),
      getMonthlySummary(year, month),
    ]);

    if (budgetInfo.effectiveAmountPaise <= 0) return;

    const progress = calculateBudgetProgress(
      budgetInfo.effectiveAmountPaise,
      monthlySummary.expense,
    );

    if (!progress.isWarning80 && !progress.isExceeded) return;

    const monthKey = `${year}-${String(month).padStart(2, '0')}`;
    const store = useUIStore.getState();
    const prevNotified = store.notifiedBudgetLevelByMonth[monthKey];
    const targetLevel: '80' | '100' = progress.isExceeded ? '100' : '80';

    if (prevNotified === '100' || prevNotified === targetLevel) {
      return;
    }

    store.markBudgetLevelNotified(monthKey, targetLevel);

    await triggerBudgetWarningNotification({
      monthLabel: formatMonthYear(year, month, true),
      percentage: progress.percentageConsumed,
      spentLabel: formatCurrency(
        progress.spentAmount,
        appSettings.currencySymbol,
      ),
      budgetLabel: formatCurrency(
        progress.budgetAmount,
        appSettings.currencySymbol,
      ),
      isExceeded: progress.isExceeded,
    });
  } catch {
    // Non-critical notification check
  }
}

export function useTransactions(filters: TransactionFilterParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.transactions, filters],
    queryFn: () => getTransactions(filters),
  });
}

export function useTransactionDetail(id: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.transaction(id ?? ''),
    queryFn: () => (id ? getTransactionById(id) : Promise.resolve(null)),
    enabled: Boolean(id),
  });
}

export function useAllTimeBalance() {
  return useQuery({
    queryKey: QUERY_KEYS.balance,
    queryFn: getAllTimeBalance,
  });
}

export function useMonthlySummary(year: number, month: number) {
  return useQuery({
    queryKey: QUERY_KEYS.monthlySummary(year, month),
    queryFn: () => getMonthlySummary(year, month),
  });
}

export function useCalendarDailyTotals(year: number, month: number) {
  return useQuery({
    queryKey: QUERY_KEYS.calendarMonth(year, month),
    queryFn: () => getDailyTotalsForMonth(year, month),
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTransactionInput) => {
      const id = await createTransaction(input);
      if (input.type === 'expense') {
        await checkAndNotifyBudgetWarning(input.transactionDate);
      }
      return id;
    },
    onSuccess: async () => {
      await invalidateAllFinancialQueries(queryClient);
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: UpdateTransactionInput;
    }) => {
      await updateTransaction(id, input);
      if (input.type === 'expense') {
        await checkAndNotifyBudgetWarning(input.transactionDate);
      }
    },
    onSuccess: async () => {
      await invalidateAllFinancialQueries(queryClient);
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTransaction,
    onSuccess: async () => {
      await invalidateAllFinancialQueries(queryClient);
    },
  });
}
