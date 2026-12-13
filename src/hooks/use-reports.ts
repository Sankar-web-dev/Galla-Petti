import { useQuery } from '@tanstack/react-query';
import { getReportAnalytics } from '@/database/repositories/transactions.repo';
import { QUERY_KEYS } from './query-keys';

export function useReportAnalytics(params: {
  startDate: string;
  endDate: string;
}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.reports, params],
    queryFn: () => getReportAnalytics(params.startDate, params.endDate),
  });
}
