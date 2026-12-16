'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { getAnalyticsOverview } from './api';

export function useAnalyticsOverview() {
  return useQuery({ queryKey: queryKeys.analytics.overview, queryFn: getAnalyticsOverview });
}
