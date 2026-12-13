import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createPaymentMethod,
  deletePaymentMethodIfUnused,
  getPaymentMethods,
  setPaymentMethodArchived,
  updatePaymentMethod,
} from '@/database/repositories/payment-methods.repo';
import { QUERY_KEYS, invalidateAllFinancialQueries } from './query-keys';

export function usePaymentMethods(options?: { includeArchived?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.paymentMethods, options ?? {}],
    queryFn: () => getPaymentMethods(options),
  });
}

export function useCreatePaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPaymentMethod,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.paymentMethods,
      });
    },
  });
}

export function useUpdatePaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: { name: string; icon: string };
    }) => updatePaymentMethod(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.paymentMethods }),
        invalidateAllFinancialQueries(queryClient),
      ]);
    },
  });
}

export function useToggleArchivePaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      setPaymentMethodArchived(id, archived),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.paymentMethods,
      });
    },
  });
}

export function useDeletePaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePaymentMethodIfUnused,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.paymentMethods,
      });
    },
  });
}
