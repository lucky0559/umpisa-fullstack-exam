import { Logger } from '@nestjs/common';
import { mockDeep } from 'jest-mock-extended';
import webPush from 'web-push';
import { loadEnv } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { PushService } from './push.service';

const endpoint = 'https://fcm.googleapis.com/fcm/send/example';
const payload = { title: 'Approved', body: 'Request approved', url: '/requests/r1' };

function setup() {
  const prisma = mockDeep<PrismaService>();
  const service = new PushService(loadEnv({ DATABASE_URL: 'postgresql://test' }), prisma);
  const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  service.onModuleInit();
  prisma.pushSubscription.findMany.mockResolvedValue([
    { id: 's1', userId: 'ana', endpoint, p256dh: 'key', auth: 'secret', createdAt: new Date() },
  ]);
  return { service, prisma, warn };
}

afterEach(() => jest.restoreAllMocks());

it('generates ephemeral keys when VAPID env is empty', () => {
  expect(setup().service.publicKey()).toMatch(/^[\w-]+$/);
});

it('rejects a subscription outside supported push services', async () => {
  const { service, prisma } = setup();
  await expect(
    service.subscribe('ana', {
      endpoint: 'https://example.test/endpoint',
      keys: { p256dh: 'key', auth: 'secret' },
    }),
  ).rejects.toThrow('Unsupported push service');
  expect(prisma.pushSubscription.upsert).not.toHaveBeenCalled();
});

it('deletes expired subscriptions and resolves', async () => {
  const { service, prisma } = setup();
  jest
    .spyOn(webPush, 'sendNotification')
    .mockRejectedValue(new webPush.WebPushError('expired', 410, {}, '', endpoint));
  await expect(service.sendToUser('ana', payload)).resolves.toBeUndefined();
  expect(prisma.pushSubscription.deleteMany).toHaveBeenCalledWith({
    where: { id: 's1', userId: 'ana', p256dh: 'key', auth: 'secret' },
  });
});

it('logs delivery failures and keeps the subscription for a later attempt', async () => {
  const { service, prisma, warn } = setup();
  jest.spyOn(webPush, 'sendNotification').mockRejectedValue(new Error('timeout'));
  await expect(service.sendToUser('ana', payload)).resolves.toBeUndefined();
  expect(warn).toHaveBeenCalledWith('Web Push delivery failed');
  expect(prisma.pushSubscription.deleteMany).not.toHaveBeenCalled();
});
