import type { QueryClient } from '@tanstack/react-query';

export const QUERY_KEYS = {
  settings: ['settings'] as const,
  categories: ['categories'] as const,
  paymentMethods: ['paymentMethods'] as const,
  transactions: ['transactions'] as const,
  transaction: (id: string) => ['transactions', 'detail', id] as const,
  balance: ['balance'] as const,
  monthlySummary: (year: number, month: number) =>
    ['monthlySummary', year, month] as const,
  calendarMonth: (year: number, month: number) =>
    ['calendar', year, month] as const,
  budget: (year: number, month: number) => ['budgets', year, month] as const,
  reports: ['reports'] as const,
};

export async function invalidateAllFinancialQueries(
  queryClient: QueryClient,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['transactions'] }),
    queryClient.invalidateQueries({ queryKey: ['balance'] }),
    queryClient.invalidateQueries({ queryKey: ['monthlySummary'] }),
    queryClient.invalidateQueries({ queryKey: ['calendar'] }),
    queryClient.invalidateQueries({ queryKey: ['reports'] }),
    queryClient.invalidateQueries({ queryKey: ['budgets'] }),
  ]);
}

export async function invalidateAllAppQueries(
  queryClient: QueryClient,
): Promise<void> {
  await queryClient.invalidateQueries();
}
