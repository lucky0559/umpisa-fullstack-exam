import { mockDeep } from 'jest-mock-extended';
import { PrismaService } from '../prisma/prisma.service';
import { AnalyticsService } from './analytics.service';

function setup() {
  const prisma = mockDeep<PrismaService>();
  (prisma.request.groupBy as unknown as jest.Mock).mockResolvedValue([]);
  prisma.request.aggregate.mockResolvedValue({ _sum: { amount: null } } as never);
  prisma.request.findMany.mockResolvedValue([]);
  prisma.$queryRaw.mockResolvedValue([] as never);
  return { prisma, service: new AnalyticsService(prisma) };
}

describe('page views', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date('2026-12-16T04:00:00Z')));
  afterEach(() => jest.useRealTimers());

  it('stores the normalized path', async () => {
    const { prisma, service } = setup();
    await service.recordPageView('ana', '/requests/cmb1x9k2p0000abcd1234efgh?tab=1');
    expect(prisma.pageView.create).toHaveBeenCalledWith({
      data: { userId: 'ana', path: '/requests/[id]' },
    });
  });

  it('counts distinct users and zero-fills the last seven UTC calendar days', async () => {
    const { prisma, service } = setup();
    (prisma.pageView.groupBy as unknown as jest.Mock).mockResolvedValue([
      { path: '/dashboard', userId: 'ana', _count: { _all: 2 } },
      { path: '/dashboard', userId: 'juan', _count: { _all: 1 } },
    ]);
    prisma.$queryRaw.mockResolvedValue([{ date: '2026-12-15', views: 3n }] as never);
    const stats = await service.pageViewStats(7);
    expect(stats.byPath).toEqual([{ path: '/dashboard', views: 3, uniqueUsers: 2 }]);
    expect(stats.daily).toHaveLength(7);
    expect(stats.daily[0]).toEqual({ date: '2026-12-10', views: 0 });
    expect(stats.daily[5]).toEqual({ date: '2026-12-15', views: 3 });
    expect(stats.daily[6]).toEqual({ date: '2026-12-16', views: 0 });
  });
});

describe('AnalyticsService.overview', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-16T04:00:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('zero-fills byStatus and byType keys', async () => {
    const { prisma, service } = setup();
    (prisma.request.groupBy as unknown as jest.Mock)
      .mockResolvedValueOnce([{ status: 'APPROVED', _count: { _all: 5 } }] as never)
      .mockResolvedValueOnce([{ type: 'LEAVE', _count: { _all: 5 } }] as never);
    const out = await service.overview();
    expect(out.byStatus).toEqual({ PENDING: 0, APPROVED: 5, REJECTED: 0, CANCELLED: 0 });
    expect(out.byType).toEqual({ LEAVE: 5, EXPENSE: 0 });
  });

  it('returns "0.00" when no approved expenses', async () => {
    const { service } = setup();
    expect((await service.overview()).approvedExpenseTotal).toBe('0.00');
  });

  it('formats the approved expense total with 2 decimals', async () => {
    const { prisma, service } = setup();
    prisma.request.aggregate.mockResolvedValue({
      _sum: { amount: { toFixed: () => '12480.50' } },
    } as never);
    expect((await service.overview()).approvedExpenseTotal).toBe('12480.50');
  });

  it('returns exactly 6 monthly buckets oldest first, zero-filled', async () => {
    const { prisma, service } = setup();
    prisma.$queryRaw.mockResolvedValue([
      { month: '2026-11', submitted: 4n, approved: 2n },
    ] as never);
    const { monthly } = await service.overview();
    expect(monthly.map((m) => m.month)).toEqual([
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(monthly[4]).toEqual({ month: '2026-11', submitted: 4, approved: 2 });
    expect(monthly[5]).toEqual({ month: '2026-12', submitted: 0, approved: 0 });
  });

  it('avgDecisionHours is the mean rounded to 1 decimal, null when none decided', async () => {
    const { prisma, service } = setup();
    expect((await service.overview()).avgDecisionHours).toBeNull();
    const t = (h: number) => new Date(Date.UTC(2026, 11, 1, h));
    prisma.request.findMany.mockResolvedValue([
      { createdAt: t(0), decidedAt: t(2) },
      { createdAt: t(0), decidedAt: t(5) },
    ] as never);
    expect((await service.overview()).avgDecisionHours).toBe(3.5);
  });
});
