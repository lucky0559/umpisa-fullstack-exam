import { NotFoundException } from '@nestjs/common';
import { mockDeep } from 'jest-mock-extended';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

const row = (over: Record<string, unknown> = {}) => ({
  id: 'n1',
  userId: 'u1',
  type: 'APPROVAL_NEEDED',
  title: 't',
  body: 'b',
  requestId: 'r1',
  readAt: null,
  createdAt: new Date('2026-12-16T01:00:00.000Z'),
  ...over,
});

function setup() {
  const prisma = mockDeep<PrismaService>();
  return { prisma, service: new NotificationsService(prisma) };
}

describe('NotificationsService', () => {
  it('createInTx writes one row per input via the given tx client', async () => {
    const { prisma, service } = setup();
    const tx = mockDeep<Prisma.TransactionClient>();
    tx.notification.create.mockResolvedValue(row() as never);
    const out = await service.createInTx(tx, [
      { userId: 'u1', type: 'APPROVAL_NEEDED', title: 'a', body: 'b', requestId: 'r1' },
      { userId: 'u2', type: 'REQUEST_ADVANCED', title: 'a', body: 'b', requestId: 'r1' },
    ]);
    expect(tx.notification.create).toHaveBeenCalledTimes(2);
    expect(prisma.notification.create).not.toHaveBeenCalled();
    expect(out[0]).toMatchObject({ userId: 'u1', createdAt: '2026-12-16T01:00:00.000Z' });
  });

  it("markRead throws NotFound for another user's notification", async () => {
    const { prisma, service } = setup();
    prisma.notification.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.markRead('u1', 'n9')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'n9', userId: 'u1' } }),
    );
  });

  it('markRead returns the dto when the row belongs to the caller', async () => {
    const { prisma, service } = setup();
    prisma.notification.updateMany.mockResolvedValue({ count: 1 });
    prisma.notification.findUniqueOrThrow.mockResolvedValue(row({ readAt: new Date() }) as never);
    const dto = await service.markRead('u1', 'n1');
    expect(dto.readAt).not.toBeNull();
  });

  it('markAllRead only touches unread rows of the caller', async () => {
    const { prisma, service } = setup();
    prisma.notification.updateMany.mockResolvedValue({ count: 3 });
    expect(await service.markAllRead('u1')).toEqual({ updated: 3 });
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'u1', readAt: null } }),
    );
  });

  it('list returns paginated newest-first', async () => {
    const { prisma, service } = setup();
    prisma.notification.findMany.mockResolvedValue([row()] as never);
    prisma.notification.count.mockResolvedValue(11);
    const page = await service.list('u1', { page: 2, pageSize: 10 });
    expect(prisma.notification.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      orderBy: { createdAt: 'desc' },
      skip: 10,
      take: 10,
    });
    expect(page).toMatchObject({ page: 2, pageSize: 10, total: 11 });
    expect(page.items).toHaveLength(1);
  });

  it('unreadCount counts unread rows of the caller', async () => {
    const { prisma, service } = setup();
    prisma.notification.count.mockResolvedValue(4);
    expect(await service.unreadCount('u1')).toEqual({ count: 4 });
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { userId: 'u1', readAt: null },
    });
  });
});
