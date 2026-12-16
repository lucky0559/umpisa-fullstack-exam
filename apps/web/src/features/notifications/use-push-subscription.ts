'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

const pushKey = ['push-subscription'];

function supportsPush() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function publicKey(): Promise<string> {
  const { data } = await api.get<{ publicKey: string }>('/push/public-key');
  return data.publicKey;
}

function keyBytes(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (char) =>
    char.charCodeAt(0),
  );
}

function usesKey(subscription: PushSubscription, key: Uint8Array) {
  const current = new Uint8Array(subscription.options.applicationServerKey ?? new ArrayBuffer(0));
  return current.length === key.length && current.every((byte, index) => byte === key[index]);
}

export function usePushSubscription() {
  const client = useQueryClient();
  const status = useQuery({
    queryKey: pushKey,
    queryFn: async () => {
      if (!supportsPush())
        return { supported: false, permission: 'default' as const, subscribed: false };
      const registration = await navigator.serviceWorker.getRegistration('/');
      const subscription = await registration?.pushManager.getSubscription();
      return {
        supported: true,
        permission: Notification.permission,
        subscribed: !!subscription && usesKey(subscription, keyBytes(await publicKey())),
      };
    },
    retry: false,
  });
  const toggle = useMutation({
    mutationFn: async (enable: boolean) => {
      if (enable) {
        if ((await Notification.requestPermission()) !== 'granted') return;
        await navigator.serviceWorker.register('/sw.js');
        const registration = await navigator.serviceWorker.ready;
        const key = keyBytes(await publicKey());
        let subscription = await registration.pushManager.getSubscription();
        if (subscription && !usesKey(subscription, key)) {
          await api.delete('/push/subscriptions', { data: { endpoint: subscription.endpoint } });
          await subscription.unsubscribe();
          subscription = null;
        }
        subscription ??= await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
        try {
          await api.post('/push/subscriptions', subscription.toJSON());
        } catch (error) {
          await subscription.unsubscribe();
          throw error;
        }
      } else {
        const registration = await navigator.serviceWorker.getRegistration('/');
        const subscription = await registration?.pushManager.getSubscription();
        if (!subscription) return;
        await api.delete('/push/subscriptions', { data: { endpoint: subscription.endpoint } });
        await subscription.unsubscribe();
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey: pushKey }),
  });
  return { status, toggle };
}
