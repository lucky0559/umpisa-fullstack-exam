import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  countLeaveDays,
  requiredApprovalLevels,
  toCentavos,
  type CreateRequestInput,
  type DecisionInput,
  type ListRequestsQuery,
  type Paginated,
  type PaginationQuery,
  type RequestDetail,
  type RequestSummary,
} from '@pirma/shared';
import type { AuthUser } from '../common/auth/current-user.decorator';
import { paginate, toSkipTake } from '../common/pagination';
import type { Prisma } from '../generated/prisma/client';
import { NotificationsService, type NotifyInput } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { buildApprovalChain, planCancel, planDecision } from './approval-workflow';
import {
  formatReference,
  REQUEST_INCLUDE,
  requestTitle,
  toDetail,
  toSummary,
  type RequestRow,
} from './request.mapper';

const ALREADY_PROCESSED = 'This request has already been processed';

@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeService,
  ) {}

  async create(user: AuthUser, input: CreateRequestInput): Promise<RequestDetail> {
    const { detail, notices } = await this.prisma.$transaction(async (tx) => {
      const requester = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { managerId: true },
      });
      const admins = await tx.user.findMany({
        where: { role: 'ADMIN' },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });

      const isLeave = input.type === 'LEAVE';
      const days = isLeave ? countLeaveDays(input.startDate, input.endDate) : null;
      const levels = isLeave
        ? requiredApprovalLevels({ type: 'LEAVE', days: days ?? 0 })
        : requiredApprovalLevels({ type: 'EXPENSE', amountCentavos: toCentavos(input.amount) });
      const chain = buildApprovalChain({
        requesterId: user.id,
        managerId: requester.managerId,
        adminIds: admins.map((a) => a.id),
        levels,
      });

      const row = await tx.request.create({
        data: {
          type: input.type,
          reason: input.reason,
          requesterId: user.id,
          ...(isLeave
            ? {
                leaveType: input.leaveType,
                startDate: new Date(`${input.startDate}T00:00:00.000Z`),
                endDate: new Date(`${input.endDate}T00:00:00.000Z`),
                days,
              }
            : { expenseCategory: input.expenseCategory, amount: input.amount }),
          steps: { create: chain },
        },
        include: REQUEST_INCLUDE,
      });

      const notices = await this.notifications.createInTx(tx, [
        {
          userId: chain[0].approverId,
          type: 'APPROVAL_NEEDED',
          title: 'Approval needed',
          body: `${row.requester.name} filed ${formatReference(row.reference)}: ${requestTitle(row)}`,
          requestId: row.id,
        },
      ]);
      return { detail: toDetail(row, user), notices };
    });
    this.realtime.dispatch(notices);
    return detail;
  }

  async list(user: AuthUser, q: ListRequestsQuery): Promise<Paginated<RequestSummary>> {
    const where: Prisma.RequestWhereInput = {
      requesterId: user.id,
      ...(q.status && { status: q.status }),
      ...(q.type && { type: q.type }),
    };
    return this.page(where, 'desc', q);
  }

  async approvalsQueue(user: AuthUser, q: ListRequestsQuery): Promise<Paginated<RequestSummary>> {
    const where: Prisma.RequestWhereInput = {
      steps: { some: { approverId: user.id, status: 'PENDING' } },
      ...(q.type && { type: q.type }),
    };
    return this.page(where, 'asc', q);
  }

  async findOne(user: AuthUser, id: string): Promise<RequestDetail> {
    const row = await this.prisma.request.findUnique({ where: { id }, include: REQUEST_INCLUDE });
    const allowed =
      row &&
      (row.requesterId === user.id ||
        user.role === 'ADMIN' ||
        row.steps.some((s) => s.approverId === user.id));
    if (!row || !allowed) throw new NotFoundException('Request not found');
    return toDetail(row, user);
  }

  async cancel(user: AuthUser, id: string): Promise<RequestDetail> {
    const { detail, notices } = await this.prisma.$transaction(async (tx) => {
      const row = await this.load(tx, id);
      const plan = planCancel(row, user.id);

      const { count } = await tx.request.updateMany({
        where: { id, requesterId: user.id, status: 'PENDING', currentLevel: row.currentLevel },
        data: { status: 'CANCELLED', decidedAt: new Date() },
      });
      if (count !== 1) throw new ConflictException(ALREADY_PROCESSED);

      await tx.approvalStep.updateMany({
        where: { id: { in: plan.skipStepIds } },
        data: { status: 'SKIPPED' },
      });
      const notices = plan.currentApproverId
        ? await this.notifications.createInTx(tx, [
            {
              userId: plan.currentApproverId,
              type: 'REQUEST_CANCELLED',
              title: 'Request cancelled',
              body: `${row.requester.name} cancelled ${formatReference(row.reference)}.`,
              requestId: id,
            },
          ])
        : [];
      return { detail: toDetail(await this.reload(tx, id), user), notices };
    });
    this.realtime.dispatch(notices);
    return detail;
  }

  /** The only method that changes approval status. Conditional updates make a double approve impossible. */
  async decide(user: AuthUser, id: string, input: DecisionInput): Promise<RequestDetail> {
    const { detail, notices } = await this.prisma.$transaction(async (tx) => {
      const row = await this.load(tx, id);
      const plan = planDecision(row, user.id, input.action);
      const now = new Date();
      const isFinal = plan.outcome !== 'ADVANCED';

      // Cancel and decide lock the request before its steps.
      const request = await tx.request.updateMany({
        where: { id, status: 'PENDING', currentLevel: plan.expectedLevel },
        data: {
          status: plan.requestStatus,
          currentLevel: plan.nextLevel,
          decidedAt: isFinal ? now : null,
        },
      });
      if (request.count !== 1) throw new ConflictException(ALREADY_PROCESSED);

      const step = await tx.approvalStep.updateMany({
        where: { id: plan.stepId, approverId: user.id, status: 'PENDING' },
        data: { status: plan.stepStatus, comment: input.comment || null, decidedAt: now },
      });
      if (step.count !== 1) throw new ConflictException(ALREADY_PROCESSED);

      if (plan.activateStepId) {
        await tx.approvalStep.update({
          where: { id: plan.activateStepId },
          data: { status: 'PENDING' },
        });
      }
      if (plan.skipStepIds.length > 0) {
        await tx.approvalStep.updateMany({
          where: { id: { in: plan.skipStepIds } },
          data: { status: 'SKIPPED' },
        });
      }

      const notices = await this.notifications.createInTx(
        tx,
        this.decisionNotices(row, user, plan, input),
      );
      return { detail: toDetail(await this.reload(tx, id), user), notices };
    });
    this.realtime.dispatch(notices);
    return detail;
  }

  private decisionNotices(
    row: RequestRow,
    actor: AuthUser,
    plan: ReturnType<typeof planDecision>,
    input: DecisionInput,
  ): NotifyInput[] {
    const ref = formatReference(row.reference);
    const comment = input.comment ? ` Comment: "${input.comment}"` : '';
    const requesterNotice = {
      userId: row.requesterId,
      requestId: row.id,
      ...(plan.outcome === 'ADVANCED' && {
        type: 'REQUEST_ADVANCED' as const,
        title: 'Request moved to the next level',
        body: `${actor.name} approved ${ref}. It now awaits the next approver.${comment}`,
      }),
      ...(plan.outcome === 'APPROVED' && {
        type: 'REQUEST_APPROVED' as const,
        title: 'Request approved',
        body: `${actor.name} approved ${ref}.${comment}`,
      }),
      ...(plan.outcome === 'REJECTED' && {
        type: 'REQUEST_REJECTED' as const,
        title: 'Request rejected',
        body: `${actor.name} rejected ${ref}.${comment}`,
      }),
    } as NotifyInput;

    const notices = [requesterNotice];
    if (plan.nextApproverId) {
      notices.push({
        userId: plan.nextApproverId,
        type: 'APPROVAL_NEEDED',
        title: 'Approval needed',
        body: `${row.requester.name} filed ${ref}: ${requestTitle(row)}`,
        requestId: row.id,
      });
    }
    return notices;
  }

  private async page(
    where: Prisma.RequestWhereInput,
    order: 'asc' | 'desc',
    q: PaginationQuery,
  ): Promise<Paginated<RequestSummary>> {
    const [rows, total] = await Promise.all([
      this.prisma.request.findMany({
        where,
        include: REQUEST_INCLUDE,
        orderBy: { createdAt: order },
        ...toSkipTake(q),
      }),
      this.prisma.request.count({ where }),
    ]);
    return paginate(rows.map(toSummary), total, q);
  }

  private async load(tx: Prisma.TransactionClient, id: string): Promise<RequestRow> {
    const row = await tx.request.findUnique({ where: { id }, include: REQUEST_INCLUDE });
    if (!row) throw new NotFoundException('Request not found');
    return row;
  }

  private reload(tx: Prisma.TransactionClient, id: string): Promise<RequestRow> {
    return tx.request.findUniqueOrThrow({ where: { id }, include: REQUEST_INCLUDE });
  }
}
