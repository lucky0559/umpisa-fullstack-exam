'use client';

import { notificationHref, type NotificationDto } from '@pirma/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

export function useNotificationStream() {
  const client = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const stream = new EventSource(`${api.defaults.baseURL}/notifications/stream`, {
      withCredentials: true,
    });
    const refresh = () => {
      for (const queryKey of [
        queryKeys.notifications.all,
        queryKeys.requests.all,
        queryKeys.approvals.all,
        queryKeys.dashboard,
      ]) {
        void client.invalidateQueries({ queryKey });
      }
    };
    stream.onopen = refresh;
    stream.onmessage = (event: MessageEvent<string>) => {
      const notification = JSON.parse(event.data) as NotificationDto;
      refresh();
      toast(notification.title, {
        description: notification.body,
        action: { label: 'Open', onClick: () => router.push(notificationHref(notification)) },
      });
    };
    return () => stream.close();
  }, [client, router]);
}
