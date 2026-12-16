import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { usePageViewTracking } from './use-page-view-tracking';

let mockPath = '/dashboard';
jest.mock('next/navigation', () => ({ usePathname: () => mockPath }));
jest.mock('@/lib/api', () => ({ api: { post: jest.fn().mockResolvedValue({}) } }));

it('tracks once per navigation after login, including under Strict Mode', () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </StrictMode>
  );
  const { rerender } = renderHook(
    ({ userId }: { userId?: string }) => usePageViewTracking(userId),
    {
      initialProps: { userId: undefined as string | undefined },
      wrapper,
    },
  );
  expect(api.post).not.toHaveBeenCalled();
  rerender({ userId: 'ana' });
  rerender({ userId: 'ana' });
  expect(api.post).toHaveBeenCalledTimes(1);
  mockPath = '/requests';
  rerender({ userId: 'ana' });
  expect(api.post).toHaveBeenNthCalledWith(2, '/analytics/page-views', { path: '/requests' });
});
