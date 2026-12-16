import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  buildApprovalChain,
  planCancel,
  planDecision,
  type WorkflowRequest,
} from './approval-workflow';

describe('buildApprovalChain', () => {
  it('builds one PENDING manager step for a 1-level request', () => {
    expect(
      buildApprovalChain({ requesterId: 'u', managerId: 'mgr', adminIds: ['adm'], levels: 1 }),
    ).toEqual([{ level: 1, approverId: 'mgr', status: 'PENDING' }]);
  });

  it('adds a WAITING admin step at level 2 when levels=2', () => {
    expect(
      buildApprovalChain({ requesterId: 'u', managerId: 'mgr', adminIds: ['adm'], levels: 2 }),
    ).toEqual([
      { level: 1, approverId: 'mgr', status: 'PENDING' },
      { level: 2, approverId: 'adm', status: 'WAITING' },
    ]);
  });

  it('uses an admin as level 1 when requester has no manager', () => {
    expect(
      buildApprovalChain({ requesterId: 'u', managerId: null, adminIds: ['adm'], levels: 1 }),
    ).toEqual([{ level: 1, approverId: 'adm', status: 'PENDING' }]);
  });

  it('collapses duplicate approver when manager is the admin', () => {
    expect(
      buildApprovalChain({ requesterId: 'u', managerId: 'adm', adminIds: ['adm'], levels: 2 }),
    ).toEqual([{ level: 1, approverId: 'adm', status: 'PENDING' }]);
  });

  it('never assigns the requester as approver', () => {
    const chain = buildApprovalChain({
      requesterId: 'adm1',
      managerId: null,
      adminIds: ['adm1', 'adm2'],
      levels: 2,
    });
    expect(chain.map((s) => s.approverId)).toEqual(['adm2']);
  });

  it('throws 422 when no approver is available', () => {
    expect(() =>
      buildApprovalChain({ requesterId: 'adm1', managerId: null, adminIds: ['adm1'], levels: 1 }),
    ).toThrow(UnprocessableEntityException);
  });
});

const twoLevel = (over: Partial<WorkflowRequest> = {}): WorkflowRequest => ({
  status: 'PENDING',
  currentLevel: 1,
  requesterId: 'u',
  steps: [
    { id: 's1', level: 1, approverId: 'mgr', status: 'PENDING' },
    { id: 's2', level: 2, approverId: 'adm', status: 'WAITING' },
  ],
  ...over,
});

describe('planDecision', () => {
  it('advances to level 2 on approve at level 1 of 2', () => {
    expect(planDecision(twoLevel(), 'mgr', 'APPROVE')).toEqual({
      stepId: 's1',
      expectedLevel: 1,
      stepStatus: 'APPROVED',
      requestStatus: 'PENDING',
      nextLevel: 2,
      activateStepId: 's2',
      skipStepIds: [],
      outcome: 'ADVANCED',
      nextApproverId: 'adm',
    });
  });

  it('approves request on final level approve', () => {
    const req = twoLevel({
      currentLevel: 2,
      steps: [
        { id: 's1', level: 1, approverId: 'mgr', status: 'APPROVED' },
        { id: 's2', level: 2, approverId: 'adm', status: 'PENDING' },
      ],
    });
    const plan = planDecision(req, 'adm', 'APPROVE');
    expect(plan).toMatchObject({
      outcome: 'APPROVED',
      requestStatus: 'APPROVED',
      activateStepId: null,
    });
  });

  it('rejects and skips remaining steps', () => {
    const plan = planDecision(twoLevel(), 'mgr', 'REJECT');
    expect(plan).toMatchObject({
      outcome: 'REJECTED',
      requestStatus: 'REJECTED',
      stepStatus: 'REJECTED',
      skipStepIds: ['s2'],
    });
  });

  it('forbids approving own request', () => {
    const req = twoLevel({ requesterId: 'mgr' });
    expect(() => planDecision(req, 'mgr', 'APPROVE')).toThrow(
      'You cannot approve your own request',
    );
  });

  it('forbids level-2 approver acting while level 1 pending', () => {
    expect(() => planDecision(twoLevel(), 'adm', 'APPROVE')).toThrow(ForbiddenException);
  });

  it('conflicts when the actor already decided their own step', () => {
    const req = twoLevel({
      currentLevel: 2,
      steps: [
        { id: 's1', level: 1, approverId: 'mgr', status: 'APPROVED' },
        { id: 's2', level: 2, approverId: 'adm', status: 'PENDING' },
      ],
    });
    expect(() => planDecision(req, 'mgr', 'APPROVE')).toThrow(
      'This request has already been processed',
    );
  });

  it('conflicts when request already APPROVED', () => {
    expect(() => planDecision(twoLevel({ status: 'APPROVED' }), 'mgr', 'APPROVE')).toThrow(
      ConflictException,
    );
  });
});

describe('planCancel', () => {
  it('forbids non-requester', () => {
    expect(() => planCancel(twoLevel(), 'mgr')).toThrow(ForbiddenException);
  });
  it('conflicts when not PENDING', () => {
    expect(() => planCancel(twoLevel({ status: 'REJECTED' }), 'u')).toThrow(
      'Only pending requests can be cancelled',
    );
  });
  it('skips WAITING and PENDING steps and reports the current approver', () => {
    expect(planCancel(twoLevel(), 'u')).toEqual({
      skipStepIds: ['s1', 's2'],
      currentApproverId: 'mgr',
    });
  });
});
