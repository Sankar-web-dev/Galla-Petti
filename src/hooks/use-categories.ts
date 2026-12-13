import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCategory,
  deleteCategoryIfUnused,
  getCategories,
  setCategoryArchived,
  updateCategory,
} from '@/database/repositories/categories.repo';
import type { TransactionType } from '@/types';
import { QUERY_KEYS, invalidateAllFinancialQueries } from './query-keys';

export function useCategories(options?: {
  type?: TransactionType;
  includeArchived?: boolean;
}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.categories, options ?? {}],
    queryFn: () => getCategories(options),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: { name: string; icon: string; color: string };
    }) => updateCategory(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories }),
        invalidateAllFinancialQueries(queryClient),
      ]);
    },
  });
}

export function useToggleArchiveCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      setCategoryArchived(id, archived),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCategoryIfUnused,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
    },
  });
}
