import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { RequestStatus, StepStatus } from '@pirma/shared';

export interface ChainStep {
  level: number;
  approverId: string;
  status: 'PENDING' | 'WAITING';
}

/** Level 1 is the manager (or first admin), level 2 the first admin; never the requester, never twice in a row. */
export function buildApprovalChain(input: {
  requesterId: string;
  managerId: string | null;
  adminIds: string[];
  levels: 1 | 2;
}): ChainStep[] {
  const firstAdmin = input.adminIds.find((id) => id !== input.requesterId) ?? null;
  const candidates = [input.managerId ?? firstAdmin, input.levels === 2 ? firstAdmin : null];

  const approvers: string[] = [];
  for (const id of candidates) {
    if (!id || id === input.requesterId || id === approvers[approvers.length - 1]) continue;
    approvers.push(id);
  }
  if (approvers.length === 0) {
    throw new UnprocessableEntityException('No approver is available for this request');
  }
  return approvers.map((approverId, i) => ({
    level: i + 1,
    approverId,
    status: i === 0 ? 'PENDING' : 'WAITING',
  }));
}

export interface WorkflowRequest {
  status: RequestStatus;
  currentLevel: number;
  requesterId: string;
  steps: { id: string; level: number; approverId: string; status: StepStatus }[];
}

export interface DecisionPlan {
  stepId: string;
  expectedLevel: number;
  stepStatus: 'APPROVED' | 'REJECTED';
  requestStatus: RequestStatus;
  nextLevel: number;
  activateStepId: string | null;
  skipStepIds: string[];
  outcome: 'ADVANCED' | 'APPROVED' | 'REJECTED';
  nextApproverId: string | null;
}

export function planDecision(
  req: WorkflowRequest,
  actorId: string,
  action: 'APPROVE' | 'REJECT',
): DecisionPlan {
  if (req.status !== 'PENDING') {
    throw new ConflictException('This request has already been processed');
  }
  if (req.requesterId === actorId) {
    throw new ForbiddenException('You cannot approve your own request');
  }
  const step = req.steps.find(
    (s) => s.level === req.currentLevel && s.approverId === actorId && s.status === 'PENDING',
  );
  if (!step) {
    const alreadyDecided = req.steps.some(
      (s) => s.approverId === actorId && (s.status === 'APPROVED' || s.status === 'REJECTED'),
    );
    throw alreadyDecided
      ? new ConflictException('This request has already been processed')
      : new ForbiddenException('This request is not awaiting your approval');
  }

  const base = { stepId: step.id, expectedLevel: req.currentLevel };

  if (action === 'REJECT') {
    return {
      ...base,
      stepStatus: 'REJECTED',
      requestStatus: 'REJECTED',
      nextLevel: req.currentLevel,
      activateStepId: null,
      skipStepIds: req.steps
        .filter((s) => s.id !== step.id && (s.status === 'WAITING' || s.status === 'PENDING'))
        .map((s) => s.id),
      outcome: 'REJECTED',
      nextApproverId: null,
    };
  }

  const next = req.steps
    .filter((s) => s.level > req.currentLevel && s.status === 'WAITING')
    .sort((a, b) => a.level - b.level)[0];

  if (next) {
    return {
      ...base,
      stepStatus: 'APPROVED',
      requestStatus: 'PENDING',
      nextLevel: next.level,
      activateStepId: next.id,
      skipStepIds: [],
      outcome: 'ADVANCED',
      nextApproverId: next.approverId,
    };
  }
  return {
    ...base,
    stepStatus: 'APPROVED',
    requestStatus: 'APPROVED',
    nextLevel: req.currentLevel,
    activateStepId: null,
    skipStepIds: [],
    outcome: 'APPROVED',
    nextApproverId: null,
  };
}

export function planCancel(
  req: WorkflowRequest,
  actorId: string,
): { skipStepIds: string[]; currentApproverId: string | null } {
  if (req.requesterId !== actorId) {
    throw new ForbiddenException('Only the requester can cancel this request');
  }
  if (req.status !== 'PENDING') {
    throw new ConflictException('Only pending requests can be cancelled');
  }
  const open = req.steps.filter((s) => s.status === 'WAITING' || s.status === 'PENDING');
  return {
    skipStepIds: open.map((s) => s.id),
    currentApproverId: open.find((s) => s.status === 'PENDING')?.approverId ?? null,
  };
}
