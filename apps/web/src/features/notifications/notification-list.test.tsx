import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { NotificationDto } from '@pirma/shared';
import { NotificationList } from './notification-list';

const n = (over: Partial<NotificationDto>): NotificationDto => ({
  id: 'n1',
  type: 'APPROVAL_NEEDED',
  title: 'Approval needed',
  body: 'Ana Reyes filed REQ-0042',
  requestId: 'r1',
  readAt: null,
  createdAt: new Date().toISOString(),
  ...over,
});

describe('NotificationList', () => {
  it('marks unread items with visible text, not color alone', () => {
    render(
      <NotificationList
        items={[
          n({ id: 'a' }),
          n({ id: 'b', title: 'Request approved', readAt: '2026-12-16T01:00:00.000Z' }),
        ]}
        onOpen={jest.fn()}
      />,
    );
    expect(screen.getAllByText('Unread')).toHaveLength(1);
    expect(screen.getByText('Request approved')).toBeInTheDocument();
  });

  it('calls onOpen with the notification when clicked', async () => {
    const onOpen = jest.fn();
    const item = n({ id: 'a' });
    render(<NotificationList items={[item]} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: /Approval needed/ }));
    expect(onOpen).toHaveBeenCalledWith(item);
  });
});
