import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteAllApplicationData,
  getAppSettings,
  setSetting,
  setSettingsBatch,
} from '@/database/repositories/settings.repo';
import { QUERY_KEYS, invalidateAllAppQueries } from './query-keys';

export function useAppSettings() {
  return useQuery({
    queryKey: QUERY_KEYS.settings,
    queryFn: getAppSettings,
  });
}

export function useUpdateSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      setSetting(key, value),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.settings });
    },
  });
}

export function useUpdateSettingsBatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entries: { key: string; value: string }[]) =>
      setSettingsBatch(entries),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.settings });
    },
  });
}

export function useClearAllData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAllApplicationData,
    onSuccess: async () => {
      await invalidateAllAppQueries(queryClient);
    },
  });
}
