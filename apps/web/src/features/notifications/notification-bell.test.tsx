import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { NotificationDto } from '@pirma/shared';
import * as notificationsApi from './api';
import { NotificationBell } from './notification-bell';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
jest.mock('./api');

const api = jest.mocked(notificationsApi);

const item = (over: Partial<NotificationDto> = {}): NotificationDto => ({
  id: 'n1',
  type: 'APPROVAL_NEEDED',
  title: 'Approval needed',
  body: 'Ana Reyes filed REQ-0042',
  requestId: 'r1',
  readAt: null,
  createdAt: new Date().toISOString(),
  ...over,
});

function setup(unread: number, items: NotificationDto[] = [item()]) {
  api.unreadCount.mockResolvedValue({ count: unread });
  api.listNotifications.mockResolvedValue({ items, page: 1, pageSize: 10, total: items.length });
  api.markRead.mockResolvedValue(item({ readAt: new Date().toISOString() }));
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <NotificationBell />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
});

describe('NotificationBell', () => {
  it('shows the unread count with an accessible label', async () => {
    setup(3);
    expect(
      await screen.findByRole('button', { name: 'Notifications, 3 unread' }),
    ).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('caps the badge at 9+', async () => {
    setup(12);
    expect(
      await screen.findByRole('button', { name: 'Notifications, 12 unread' }),
    ).toBeInTheDocument();
    expect(screen.getByText('9+')).toBeInTheDocument();
  });

  it('says there are no unread notifications when the count is 0', async () => {
    setup(0);
    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('marks a notification read and navigates to its request when clicked', async () => {
    setup(1);
    await userEvent.click(await screen.findByRole('button', { name: /Notifications, 1 unread/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Approval needed/ }));
    await waitFor(() => expect(api.markRead).toHaveBeenCalled());
    expect(api.markRead.mock.calls[0][0]).toBe('n1');
    expect(push).toHaveBeenCalledWith('/approvals/r1');
  });

  it('does not re-mark an already read notification but still navigates', async () => {
    setup(0, [item({ type: 'REQUEST_APPROVED', readAt: '2026-12-16T01:00:00.000Z' })]);
    await userEvent.click(await screen.findByRole('button', { name: 'Notifications' }));
    await userEvent.click(await screen.findByRole('button', { name: /Approval needed/ }));
    expect(api.markRead).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith('/requests/r1');
  });

  it('links to the full list', async () => {
    setup(1);
    await userEvent.click(await screen.findByRole('button', { name: /Notifications, 1 unread/ }));
    expect(await screen.findByRole('link', { name: 'View all' })).toHaveAttribute(
      'href',
      '/notifications',
    );
  });
});
