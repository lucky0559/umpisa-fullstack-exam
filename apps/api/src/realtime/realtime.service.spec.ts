import { mockDeep } from 'jest-mock-extended';
import type { CreatedNotification } from '../notifications/notifications.service';
import { PushService } from './push.service';
import { RealtimeService } from './realtime.service';

it('streams only the recipient’s notifications and omits the recipient ID', () => {
  const push = mockDeep<PushService>();
  const realtime = new RealtimeService(push);
  const listener = jest.fn();
  const stream = realtime.stream('ana').subscribe(listener);
  const row: CreatedNotification = {
    id: 'n1',
    userId: 'ana',
    type: 'REQUEST_APPROVED',
    title: 'Request approved',
    body: 'Your expense was approved',
    requestId: 'r1',
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  realtime.dispatch([{ ...row, userId: 'juan' }, row]);
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener.mock.calls[0][0].data).not.toHaveProperty('userId');
  expect(push.sendToUser).toHaveBeenCalledWith(
    'ana',
    expect.objectContaining({ url: '/requests/r1' }),
  );
  stream.unsubscribe();
});
