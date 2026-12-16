import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useNotificationStream } from './use-notification-stream';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('sonner', () => ({ toast: jest.fn() }));

it('invalidates notification and workflow queries on a message and closes on unmount', () => {
  const close = jest.fn();
  const stream: { close: () => void; onmessage: (event: MessageEvent<string>) => void } = {
    close,
    onmessage: jest.fn(),
  };
  const eventSource = jest.fn(() => stream);
  const original = globalThis.EventSource;
  globalThis.EventSource = eventSource as unknown as typeof EventSource;
  const queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  try {
    const { unmount } = renderHook(useNotificationStream, { wrapper });
    expect(eventSource).toHaveBeenCalledWith(expect.stringMatching(/\/notifications\/stream$/), {
      withCredentials: true,
    });
    stream.onmessage(
      new MessageEvent('message', {
        data: JSON.stringify({ title: 'Approved', body: 'Expense approved' }),
      }),
    );
    for (const resource of ['notifications', 'requests', 'approvals', 'dashboard']) {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: [resource] });
    }
    unmount();
    expect(close).toHaveBeenCalledTimes(1);
  } finally {
    globalThis.EventSource = original;
  }
});
