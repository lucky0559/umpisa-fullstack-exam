import { Injectable } from '@nestjs/common';
import {
  REQUEST_STATUSES,
  REQUEST_TYPES,
  type AnalyticsOverview,
  type RequestStatus,
  type RequestType,
} from '@pirma/shared';
import { PrismaService } from '../prisma/prisma.service';

const MONTHS = 6;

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
