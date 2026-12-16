import { Injectable } from '@nestjs/common';
import {
  REQUEST_STATUSES,
  REQUEST_TYPES,
  normalizePath,
  type AnalyticsOverview,
  type PageViewStats,
  type RequestStatus,
  type RequestType,
} from '@pirma/shared';
import { PrismaService } from '../prisma/prisma.service';

const MONTHS = 6;
const DAY = 86_400_000;

function zeroFilled<K extends string>(keys: readonly K[], groups: { key: string; n: number }[]) {
  return Object.fromEntries(
    keys.map((k) => [k, groups.find((g) => g.key === k)?.n ?? 0]),
  ) as Record<K, number>;
}

/** Last 6 calendar months (UTC) as YYYY-MM, oldest first. */
function lastMonths(now: Date): { keys: string[]; since: Date } {
  const keys: string[] = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(d.toISOString().slice(0, 7));
  }
  return { keys, since: new Date(`${keys[0]}-01T00:00:00.000Z`) };
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async recordPageView(userId: string, path: string): Promise<void> {
    await this.prisma.pageView.create({ data: { userId, path: normalizePath(path) } });
  }

  async pageViewStats(days: 7 | 30): Promise<PageViewStats> {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const end = new Date(today.getTime() + DAY);
    const since = new Date(end.getTime() - days * DAY);
    const [groups, dailyRows] = await Promise.all([
      this.prisma.pageView.groupBy({
        by: ['path', 'userId'],
        where: { createdAt: { gte: since, lt: end } },
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<{ date: string; views: bigint }[]>`
        SELECT to_char("createdAt", 'YYYY-MM-DD') AS date, COUNT(*) AS views
        FROM "PageView"
        WHERE "createdAt" >= ${since} AND "createdAt" < ${end}
        GROUP BY 1`,
    ]);
    const paths = new Map<string, PageViewStats['byPath'][number]>();
    for (const group of groups) {
      const counts = paths.get(group.path) ?? { path: group.path, views: 0, uniqueUsers: 0 };
      counts.views += group._count._all;
      counts.uniqueUsers++;
      paths.set(group.path, counts);
    }
    const dailyCounts = new Map(dailyRows.map(({ date, views }) => [date, Number(views)]));
    return {
      byPath: [...paths.values()]
        .sort((a, b) => b.views - a.views || a.path.localeCompare(b.path))
        .slice(0, 10),
      daily: Array.from({ length: days }, (_, index) => {
        const date = new Date(since.getTime() + index * DAY).toISOString().slice(0, 10);
        return { date, views: dailyCounts.get(date) ?? 0 };
      }),
    };
  }

  async overview(): Promise<AnalyticsOverview> {
    const { keys, since } = lastMonths(new Date());
    const [statusGroups, typeGroups, expenseSum, decided, monthlyRows] = await Promise.all([
      this.prisma.request.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.request.groupBy({ by: ['type'], _count: { _all: true } }),
      this.prisma.request.aggregate({
        where: { type: 'EXPENSE', status: 'APPROVED' },
        _sum: { amount: true },
      }),
      this.prisma.request.findMany({
        where: { status: { in: ['APPROVED', 'REJECTED'] }, decidedAt: { not: null } },
        select: { createdAt: true, decidedAt: true },
      }),
      this.prisma.$queryRaw<{ month: string; submitted: bigint; approved: bigint }[]>`
        SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month,
               COUNT(*) AS submitted,
               COUNT(*) FILTER (WHERE status = 'APPROVED') AS approved
        FROM "Request"
        WHERE "createdAt" >= ${since}
        GROUP BY 1`,
    ]);

    const hours = decided.map((r) => (r.decidedAt!.getTime() - r.createdAt.getTime()) / 3_600_000);
    return {
      byStatus: zeroFilled<RequestStatus>(
        REQUEST_STATUSES,
        statusGroups.map((g) => ({ key: g.status, n: g._count._all })),
      ),
      byType: zeroFilled<RequestType>(
        REQUEST_TYPES,
        typeGroups.map((g) => ({ key: g.type, n: g._count._all })),
      ),
      approvedExpenseTotal: expenseSum._sum.amount ? expenseSum._sum.amount.toFixed(2) : '0.00',
      avgDecisionHours:
        hours.length === 0
          ? null
          : Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10,
      monthly: keys.map((month) => {
        const row = monthlyRows.find((r) => r.month === month);
        return {
          month,
          submitted: Number(row?.submitted ?? 0),
          approved: Number(row?.approved ?? 0),
        };
      }),
    };
  }
}
