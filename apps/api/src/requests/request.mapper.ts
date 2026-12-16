import {
  formatPHP,
  type ApprovalStepDto,
  type ExpenseCategory,
  type LeaveType,
  type RequestDetail,
  type RequestStatus,
  type RequestSummary,
  type RequestType,
  type StepStatus,
} from '@pirma/shared';
import type { AuthUser } from '../common/auth/current-user.decorator';
import type { Prisma } from '../generated/prisma/client';

export const REQUEST_INCLUDE = {
  requester: { select: { id: true, name: true } },
  steps: {
    orderBy: { level: 'asc' },
    include: { approver: { select: { id: true, name: true } } },
  },
} satisfies Prisma.RequestInclude;

export type RequestRow = Prisma.RequestGetPayload<{ include: typeof REQUEST_INCLUDE }>;

/** @db.Date arrives as UTC midnight, so slicing the ISO string never shifts the day. */
export function toIsoDate(d: Date | null): string | null {
  return d ? d.toISOString().slice(0, 10) : null;
}

export function formatReference(n: number): string {
  return `REQ-${String(n).padStart(4, '0')}`;
}

const label = (v: string): string => v.charAt(0) + v.slice(1).toLowerCase();

export function requestTitle(r: {
  type: RequestType;
  leaveType: LeaveType | null;
  days: number | null;
  expenseCategory: ExpenseCategory | null;
  amount: { toFixed(digits: number): string } | null;
}): string {
  if (r.type === 'LEAVE') {
    const days = r.days ?? 0;
    return `${label(r.leaveType ?? 'VACATION')} leave · ${days} ${days === 1 ? 'day' : 'days'}`;
  }
  return `${label(r.expenseCategory ?? 'OTHER')} · ${formatPHP(r.amount ? r.amount.toFixed(2) : '0')}`;
}

export function toSummary(row: RequestRow): RequestSummary {
  return {
    id: row.id,
    reference: formatReference(row.reference),
    type: row.type,
    status: row.status as RequestStatus,
    title: requestTitle(row),
    requester: row.requester,
    leaveType: row.leaveType,
    startDate: toIsoDate(row.startDate),
    endDate: toIsoDate(row.endDate),
    days: row.days,
    expenseCategory: row.expenseCategory,
    amount: row.amount ? row.amount.toFixed(2) : null,
    currentLevel: row.currentLevel,
    totalLevels: row.steps.length,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toDetail(row: RequestRow, viewer: AuthUser): RequestDetail {
  const steps: ApprovalStepDto[] = row.steps.map((s) => ({
    level: s.level,
    status: s.status as StepStatus,
    approver: s.approver,
    comment: s.comment,
    decidedAt: s.decidedAt ? s.decidedAt.toISOString() : null,
  }));
  return {
    ...toSummary(row),
    reason: row.reason,
    steps,
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    canCancel: row.requesterId === viewer.id && row.status === 'PENDING',
    canDecide:
      row.requesterId !== viewer.id &&
      row.steps.some((s) => s.approverId === viewer.id && s.status === 'PENDING'),
  };
}
