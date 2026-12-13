import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteBudgetForMonth,
  getBudgetForMonth,
  upsertBudgetForMonth,
} from '@/database/repositories/budgets.repo';
import { QUERY_KEYS } from './query-keys';

export function useMonthBudget(year: number, month: number) {
  return useQuery({
    queryKey: QUERY_KEYS.budget(year, month),
    queryFn: () => getBudgetForMonth(year, month),
  });
}

export function useUpsertBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      year,
      month,
      amountPaise,
    }: {
      year: number;
      month: number;
      amountPaise: number;
    }) => upsertBudgetForMonth(year, month, amountPaise),
    onSuccess: async (_, vars) => {
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.budget(vars.year, vars.month),
      });
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ year, month }: { year: number; month: number }) =>
      deleteBudgetForMonth(year, month),
    onSuccess: async (_, vars) => {
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.budget(vars.year, vars.month),
      });
    },
  });
}
