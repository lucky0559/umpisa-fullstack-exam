'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { getDashboardSummary } from './api';

export function useDashboardSummary() {
  return useQuery({ queryKey: queryKeys.dashboard, queryFn: getDashboardSummary });
}
