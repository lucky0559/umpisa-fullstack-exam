import { Prisma } from '../generated/prisma/client';
import { formatReference, requestTitle, toDetail, toIsoDate, toSummary } from './request.mapper';

const base = {
  id: 'r1',
  reference: 42,
  type: 'EXPENSE' as const,
  status: 'PENDING' as const,
  reason: 'Grab rides',
  leaveType: null,
  startDate: null,
  endDate: null,
  days: null,
  expenseCategory: 'TRANSPORT' as const,
  amount: new Prisma.Decimal('1250'),
  currentLevel: 1,
  requesterId: 'u1',
  requester: { id: 'u1', name: 'Ana Reyes' },
  createdAt: new Date('2026-12-16T01:00:00.000Z'),
  updatedAt: new Date('2026-12-16T01:00:00.000Z'),
  decidedAt: null,
  steps: [
    {
      id: 's1',
      requestId: 'r1',
      level: 1,
      approverId: 'mgr',
      approver: { id: 'mgr', name: 'Juan Dela Cruz' },
      status: 'PENDING' as const,
      comment: null,
      decidedAt: null,
    },
  ],
};

describe('request.mapper', () => {
  it('serializes @db.Date without timezone shift', () => {
    expect(toIsoDate(new Date('2026-12-24T00:00:00.000Z'))).toBe('2026-12-24');
    expect(toIsoDate(null)).toBeNull();
  });

  it('formats reference and expense title', () => {
    expect(formatReference(42)).toBe('REQ-0042');
    expect(requestTitle(base)).toBe('Transport · ₱1,250.00');
  });

  it('titles leave with singular and plural days', () => {
    const leave = { ...base, type: 'LEAVE' as const, leaveType: 'VACATION' as const, amount: null };
    expect(requestTitle({ ...leave, days: 3 })).toBe('Vacation leave · 3 days');
    expect(requestTitle({ ...leave, days: 1 })).toBe('Vacation leave · 1 day');
  });

  it('toSummary exposes amount as a 2-decimal string and totalLevels', () => {
    const s = toSummary(base);
    expect(s).toMatchObject({ reference: 'REQ-0042', amount: '1250.00', totalLevels: 1 });
  });

  it('canDecide is true for the pending approver and canCancel for the requester', () => {
    expect(toDetail(base, { id: 'mgr', role: 'APPROVER', name: 'J' }).canDecide).toBe(true);
    expect(toDetail(base, { id: 'u1', role: 'EMPLOYEE', name: 'A' })).toMatchObject({
      canCancel: true,
      canDecide: false,
    });
  });

  it('canDecide is false for the requester even if listed as approver', () => {
    const self = { ...base, steps: [{ ...base.steps[0], approverId: 'u1' }] };
    expect(toDetail(self, { id: 'u1', role: 'APPROVER', name: 'A' }).canDecide).toBe(false);
  });

  it('canCancel is false once the request is no longer pending', () => {
    const done = { ...base, status: 'APPROVED' as const };
    expect(toDetail(done, { id: 'u1', role: 'EMPLOYEE', name: 'A' }).canCancel).toBe(false);
  });
});
