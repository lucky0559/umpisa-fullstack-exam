import { ConflictException, NotFoundException } from '@nestjs/common';
import { mockDeep } from 'jest-mock-extended';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { RequestsService } from './requests.service';

const emp = { id: 'u1', role: 'EMPLOYEE' as const, name: 'Ana Reyes' };
const mgr = { id: 'mgr', role: 'APPROVER' as const, name: 'Juan Dela Cruz' };

const step = (over: Record<string, unknown>) => ({
  id: 's1',
  requestId: 'r1',
  level: 1,
  approverId: 'mgr',
  approver: { id: 'mgr', name: 'Juan Dela Cruz' },
  status: 'PENDING',
  comment: null,
  decidedAt: null,
  ...over,
});

const row = (over: Record<string, unknown> = {}) => ({
  id: 'r1',
  reference: 1,
  type: 'LEAVE',
  status: 'PENDING',
  reason: 'Family trip',
  leaveType: 'VACATION',
  startDate: new Date('2026-12-21T00:00:00.000Z'),
  endDate: new Date('2026-12-24T00:00:00.000Z'),
  days: 4,
  expenseCategory: null,
  amount: null,
  currentLevel: 1,
  requesterId: 'u1',
  requester: { id: 'u1', name: 'Ana Reyes' },
  createdAt: new Date('2026-12-16T01:00:00.000Z'),
  updatedAt: new Date('2026-12-16T01:00:00.000Z'),
  decidedAt: null,
  steps: [
    step({}),
    step({
      id: 's2',
      level: 2,
      approverId: 'adm',
      approver: { id: 'adm', name: 'Maria Santos' },
      status: 'WAITING',
    }),
  ],
  ...over,
});

function setup() {
  const prisma = mockDeep<PrismaService>();
  prisma.$transaction.mockImplementation(((cb: (tx: unknown) => unknown) => cb(prisma)) as never);
  const notifications = mockDeep<NotificationsService>();
  notifications.createInTx.mockResolvedValue([]);
  const realtime = mockDeep<RealtimeService>();
  return {
    prisma,
    notifications,
    realtime,
    service: new RequestsService(prisma, notifications, realtime),
  };
}

describe('RequestsService.create', () => {
  const leave = {
    type: 'LEAVE' as const,
    leaveType: 'VACATION' as const,
    startDate: '2026-12-21',
    endDate: '2026-12-24',
    reason: 'Family trip',
  };

  function ready() {
    const ctx = setup();
    ctx.prisma.user.findUniqueOrThrow.mockResolvedValue({ managerId: 'mgr' } as never);
    ctx.prisma.user.findMany.mockResolvedValue([{ id: 'adm' }] as never);
    ctx.prisma.request.create.mockResolvedValue(row() as never);
    return ctx;
  }

  it('stores days from countLeaveDays and a 2-step chain for 4-day leave', async () => {
    const { prisma, service } = ready();
    await service.create(emp, leave);
    const data = prisma.request.create.mock.calls[0][0].data as {
      days: number;
      steps: { create: { level: number; approverId: string; status: string }[] };
    };
    expect(data.days).toBe(4);
    expect(data.steps.create).toEqual([
      { level: 1, approverId: 'mgr', status: 'PENDING' },
      { level: 2, approverId: 'adm', status: 'WAITING' },
    ]);
  });

  it('stores a 1-step chain for an expense of exactly ₱5,000.00', async () => {
    const { prisma, service } = ready();
    await service.create(emp, {
      type: 'EXPENSE',
      expenseCategory: 'MEALS',
      amount: '5000.00',
      reason: 'Team lunch',
    });
    const data = prisma.request.create.mock.calls[0][0].data as { steps: { create: unknown[] } };
    expect(data.steps.create).toHaveLength(1);
  });

  it('notifies the level-1 approver inside the same transaction', async () => {
    const { prisma, notifications, service } = ready();
    await service.create(emp, leave);
    expect(notifications.createInTx).toHaveBeenCalledWith(prisma, [
      expect.objectContaining({ userId: 'mgr', type: 'APPROVAL_NEEDED', requestId: 'r1' }),
    ]);
  });

  it.each([false, true])(
    'dispatches only after the transaction commits (rollback: %s)',
    async (rollback) => {
      const { prisma, notifications, realtime, service } = ready();
      const notices = [
        {
          id: 'n1',
          userId: 'mgr',
          type: 'APPROVAL_NEEDED' as const,
          title: 'Approval needed',
          body: 'Ana filed a request',
          requestId: 'r1',
          readAt: null,
          createdAt: new Date().toISOString(),
        },
      ];
      notifications.createInTx.mockResolvedValue(notices);
      prisma.$transaction.mockImplementation((async (cb: (tx: unknown) => unknown) => {
        const result = await cb(prisma);
        expect(realtime.dispatch).not.toHaveBeenCalled();
        if (rollback) throw new Error('commit failed');
        return result;
      }) as never);

      const result = service.create(emp, leave);
      if (rollback) {
        await expect(result).rejects.toThrow('commit failed');
        expect(realtime.dispatch).not.toHaveBeenCalled();
      } else {
        await result;
        expect(realtime.dispatch).toHaveBeenCalledWith(notices);
      }
    },
  );
});

describe('RequestsService.decide', () => {
  function ready(r = row()) {
    const ctx = setup();
    ctx.prisma.request.findUnique.mockResolvedValue(r as never);
    ctx.prisma.request.findUniqueOrThrow.mockResolvedValue(r as never);
    ctx.prisma.approvalStep.updateMany.mockResolvedValue({ count: 1 });
    ctx.prisma.request.updateMany.mockResolvedValue({ count: 1 });
    return ctx;
  }

  it('guards the step and request with conditional updateMany', async () => {
    const { prisma, service } = ready();
    await service.decide(mgr, 'r1', { action: 'APPROVE' });
    expect(prisma.approvalStep.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 's1', approverId: 'mgr', status: 'PENDING' } }),
    );
    expect(prisma.request.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'r1', status: 'PENDING', currentLevel: 1 } }),
    );
  });

  it('throws Conflict when a concurrent approval already won', async () => {
    const { prisma, service } = ready();
    prisma.request.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.decide(mgr, 'r1', { action: 'APPROVE' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('notifies requester REQUEST_ADVANCED and next approver APPROVAL_NEEDED', async () => {
    const { prisma, notifications, service } = ready();
    await service.decide(mgr, 'r1', { action: 'APPROVE' });
    expect(prisma.approvalStep.update).toHaveBeenCalledWith({
      where: { id: 's2' },
      data: { status: 'PENDING' },
    });
    expect(notifications.createInTx).toHaveBeenCalledWith(prisma, [
      expect.objectContaining({ userId: 'u1', type: 'REQUEST_ADVANCED' }),
      expect.objectContaining({ userId: 'adm', type: 'APPROVAL_NEEDED' }),
    ]);
  });

  it('final approve sets APPROVED and notifies REQUEST_APPROVED', async () => {
    const final = row({
      currentLevel: 2,
      steps: [
        step({ status: 'APPROVED' }),
        step({
          id: 's2',
          level: 2,
          approverId: 'adm',
          approver: { id: 'adm', name: 'M' },
          status: 'PENDING',
        }),
      ],
    });
    const { prisma, notifications, service } = ready(final);
    await service.decide({ id: 'adm', role: 'ADMIN', name: 'Maria' }, 'r1', { action: 'APPROVE' });
    expect(prisma.request.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'APPROVED' }) }),
    );
    expect(notifications.createInTx).toHaveBeenCalledWith(prisma, [
      expect.objectContaining({ userId: 'u1', type: 'REQUEST_APPROVED' }),
    ]);
  });

  it('reject sets REJECTED, skips waiting steps, includes comment in notification body', async () => {
    const { prisma, notifications, service } = ready();
    await service.decide(mgr, 'r1', { action: 'REJECT', comment: 'Team is short-staffed' });
    expect(prisma.request.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'REJECTED' }) }),
    );
    expect(prisma.approvalStep.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['s2'] } },
      data: { status: 'SKIPPED' },
    });
    const [, inputs] = notifications.createInTx.mock.calls[0];
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toMatchObject({ type: 'REQUEST_REJECTED' });
    expect(inputs[0].body).toContain('Team is short-staffed');
  });

  it('throws NotFound for an unknown request', async () => {
    const { prisma, service } = ready();
    prisma.request.findUnique.mockResolvedValue(null);
    await expect(service.decide(mgr, 'nope', { action: 'APPROVE' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('RequestsService.cancel', () => {
  it('only PENDING, only requester; skips steps; notifies current approver', async () => {
    const { prisma, notifications, service } = setup();
    prisma.request.findUnique.mockResolvedValue(row() as never);
    prisma.request.findUniqueOrThrow.mockResolvedValue(row({ status: 'CANCELLED' }) as never);
    prisma.request.updateMany.mockResolvedValue({ count: 1 });
    await service.cancel(emp, 'r1');
    expect(prisma.request.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'r1', requesterId: 'u1', status: 'PENDING', currentLevel: 1 },
      }),
    );
    expect(prisma.approvalStep.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['s1', 's2'] } },
      data: { status: 'SKIPPED' },
    });
    expect(notifications.createInTx).toHaveBeenCalledWith(prisma, [
      expect.objectContaining({ userId: 'mgr', type: 'REQUEST_CANCELLED' }),
    ]);
  });

  it('conflicts when the guarded update matches nothing', async () => {
    const { prisma, service } = setup();
    prisma.request.findUnique.mockResolvedValue(row() as never);
    prisma.request.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.cancel(emp, 'r1')).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('RequestsService.findOne', () => {
  it('unrelated APPROVER gets NotFound, ADMIN gets detail', async () => {
    const { prisma, service } = setup();
    prisma.request.findUnique.mockResolvedValue(row() as never);
    await expect(
      service.findOne({ id: 'other', role: 'APPROVER', name: 'X' }, 'r1'),
    ).rejects.toBeInstanceOf(NotFoundException);
    const detail = await service.findOne({ id: 'adm9', role: 'ADMIN', name: 'Admin' }, 'r1');
    expect(detail.id).toBe('r1');
  });

  it('requester sees own request', async () => {
    const { prisma, service } = setup();
    prisma.request.findUnique.mockResolvedValue(row() as never);
    expect((await service.findOne(emp, 'r1')).canCancel).toBe(true);
  });
});

describe('RequestsService lists', () => {
  it('list: own requests newest first with filters', async () => {
    const { prisma, service } = setup();
    prisma.request.findMany.mockResolvedValue([row()] as never);
    prisma.request.count.mockResolvedValue(1);
    await service.list(emp, { page: 1, pageSize: 10, status: 'PENDING', type: 'LEAVE' });
    expect(prisma.request.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { requesterId: 'u1', status: 'PENDING', type: 'LEAVE' },
        orderBy: { createdAt: 'desc' },
      }),
    );
  });

  it('approvalsQueue: filters steps by approverId and PENDING, oldest first', async () => {
    const { prisma, service } = setup();
    prisma.request.findMany.mockResolvedValue([row()] as never);
    prisma.request.count.mockResolvedValue(1);
    await service.approvalsQueue(mgr, { page: 1, pageSize: 10 });
    expect(prisma.request.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { steps: { some: { approverId: 'mgr', status: 'PENDING' } } },
        orderBy: { createdAt: 'asc' },
      }),
    );
  });
});
