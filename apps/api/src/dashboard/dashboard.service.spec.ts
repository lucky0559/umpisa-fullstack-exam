import { mockDeep } from 'jest-mock-extended';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  it('summary zero-fills missing statuses', async () => {
    const prisma = mockDeep<PrismaService>();
    (prisma.request.groupBy as unknown as jest.Mock).mockResolvedValue([
      { status: 'PENDING', _count: { _all: 2 } },
    ] as never);
    prisma.approvalStep.count.mockResolvedValue(3);
    prisma.request.findMany.mockResolvedValue([]);
    const out = await new DashboardService(prisma).summary({
      id: 'u1',
      role: 'APPROVER',
      name: 'J',
    });
    expect(out).toEqual({
      myPending: 2,
      myApproved: 0,
      myRejected: 0,
      awaitingMyAction: 3,
      recent: [],
    });
  });

  it('counts awaiting steps for the caller and loads the 5 latest own requests', async () => {
    const prisma = mockDeep<PrismaService>();
    (prisma.request.groupBy as unknown as jest.Mock).mockResolvedValue([] as never);
    prisma.approvalStep.count.mockResolvedValue(0);
    prisma.request.findMany.mockResolvedValue([]);
    await new DashboardService(prisma).summary({ id: 'u1', role: 'EMPLOYEE', name: 'A' });
    expect(prisma.approvalStep.count).toHaveBeenCalledWith({
      where: { approverId: 'u1', status: 'PENDING' },
    });
    expect(prisma.request.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { requesterId: 'u1' },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    );
  });
});
