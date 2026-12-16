import type { LoginInput, UserDto } from '@pirma/shared';
import { api } from '@/lib/api';

export async function login(input: LoginInput): Promise<UserDto> {
  const { data } = await api.post<{ user: UserDto }>('/auth/login', input);
  return data.user;
}

export async function logout(): Promise<void> {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/');
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        await api.delete('/push/subscriptions', { data: { endpoint: subscription.endpoint } });
      }
    } catch {
      // Logout also works when browser push is unavailable.
    }
  }
  await api.post('/auth/logout');
}

export async function fetchMe(): Promise<UserDto> {
  const { data } = await api.get<UserDto>('/auth/me');
  return data;
}
