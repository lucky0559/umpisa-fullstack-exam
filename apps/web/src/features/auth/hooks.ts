'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { queryKeys } from '@/lib/query-keys';
import * as authApi from './api';
import { useAuthStore } from './auth-store';

/** Only same-site relative paths are accepted as a post-login target. */
export function safeNext(next: string | null | undefined): string {
  return next?.startsWith('/') && !next.startsWith('//') && !/[\\\t\r\n]/.test(next)
    ? next
    : '/dashboard';
}

export function useMe() {
  const setUser = useAuthStore((s) => s.setUser);
  const query = useQuery({ queryKey: queryKeys.me, queryFn: authApi.fetchMe, retry: false });
  useEffect(() => {
    if (query.data) setUser(query.data);
  }, [query.data, setUser]);
  return query;
}

export function useLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(queryKeys.me, user);
      router.replace(safeNext(params.get('next')));
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      clear();
      queryClient.clear();
      router.replace('/login');
    },
  });
}
