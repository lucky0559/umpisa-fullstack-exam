import { Injectable } from '@nestjs/common';
import type { DashboardSummary } from '@pirma/shared';
import type { AuthUser } from '../common/auth/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { REQUEST_INCLUDE, toSummary } from '../requests/request.mapper';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(user: AuthUser): Promise<DashboardSummary> {
    const [byStatus, awaitingMyAction, recent] = await Promise.all([
      this.prisma.request.groupBy({
        by: ['status'],
        where: { requesterId: user.id },
        _count: { _all: true },
      }),
      this.prisma.approvalStep.count({ where: { approverId: user.id, status: 'PENDING' } }),
      this.prisma.request.findMany({
        where: { requesterId: user.id },
        include: REQUEST_INCLUDE,
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);
    const count = (s: string) => byStatus.find((g) => g.status === s)?._count._all ?? 0;
    return {
      myPending: count('PENDING'),
      myApproved: count('APPROVED'),
      myRejected: count('REJECTED'),
      awaitingMyAction,
      recent: recent.map(toSummary),
    };
  }
}
