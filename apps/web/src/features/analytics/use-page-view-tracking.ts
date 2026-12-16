'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

export function usePageViewTracking(userId: string | undefined) {
  const path = usePathname();
  const client = useQueryClient();
  const last = useRef<{ userId: string; path: string } | null>(null);

  useEffect(() => {
    if (!userId || !path || (last.current?.userId === userId && last.current.path === path)) return;
    last.current = { userId, path };
    void api
      .post('/analytics/page-views', { path })
      .then(() =>
        Promise.all(
          ([7, 30] as const).map((days) =>
            client.invalidateQueries({ queryKey: queryKeys.analytics.pageViews(days) }),
          ),
        ),
      )
      .catch(() => {});
  }, [client, path, userId]);
}
