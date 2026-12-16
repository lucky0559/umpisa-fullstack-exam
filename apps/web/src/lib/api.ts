import { createApiClient, resolveApiBaseUrl } from './api-client';
import { queryClient } from './query-client';
import { useAuthStore } from '@/features/auth/auth-store';

export const api = createApiClient({
  baseURL: resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL),
  onUnauthorized: () => {
    useAuthStore.getState().clear();
    queryClient.clear();
    if (typeof window !== 'undefined') {
      // Hard navigation on purpose: it also drops any in-memory state left over from the dead session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
  },
});
