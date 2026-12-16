'use client';

import type { DecisionInput, ListRequestsQuery } from '@pirma/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import * as approvalsApi from './api';

export function useApprovals(q: ListRequestsQuery) {
  return useQuery({
    queryKey: queryKeys.approvals.list(q),
    queryFn: () => approvalsApi.listApprovals(q),
    placeholderData: keepPreviousData,
  });
}

export function useDecide(id: string) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.approvals.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      queryClient.invalidateQueries({ queryKey: queryKeys.requests.detail(id) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
    ]);

  return useMutation({
    mutationFn: (input: DecisionInput) => approvalsApi.decide(id, input),
    onSuccess: refresh,
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error('This request was already processed');
        void queryClient.invalidateQueries({ queryKey: queryKeys.requests.detail(id) });
      } else {
        toast.error(error instanceof ApiError ? error.message : 'Could not save your decision');
      }
    },
  });
}
