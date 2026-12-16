import { createRequestSchema, decisionSchema, paginationQuerySchema } from './schemas';

const expense = (amount: string) => ({
  type: 'EXPENSE' as const,
  expenseCategory: 'MEALS' as const,
  amount,
  reason: 'Team lunch with client',
});
const leave = (startDate: string, endDate: string) => ({
  type: 'LEAVE' as const,
  leaveType: 'VACATION' as const,
  startDate,
  endDate,
  reason: 'Family trip to Tagaytay',
});

describe('createRequestSchema', () => {
  it.each(['1,250', '1e3', '-5', '0.00', '0.99', '12.345', '100000.01', ''])(
    'rejects amount %s',
    (amount) => {
      const r = createRequestSchema.safeParse(expense(amount));
      expect(r.success).toBe(false);
      if (!r.success) expect(r.error.issues[0].path).toEqual(['amount']);
    },
  );

  it.each([
    ['1250.5', '1250.50'],
    ['5000.01', '5000.01'],
    ['100000', '100000.00'],
  ])('normalizes %s → %s', (input, output) => {
    const r = createRequestSchema.parse(expense(input));
    expect(r.type === 'EXPENSE' && r.amount).toBe(output);
  });

  it('rejects leave with endDate before startDate', () => {
    const r = createRequestSchema.safeParse(leave('2026-12-24', '2026-12-23'));
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(['endDate']);
  });

  it('rejects leave spanning only a weekend', () => {
    const r = createRequestSchema.safeParse(leave('2026-12-26', '2026-12-27'));
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(['endDate']);
  });

  it('accepts a valid leave request', () => {
    expect(createRequestSchema.safeParse(leave('2026-12-24', '2026-12-26')).success).toBe(true);
  });
});

describe('decisionSchema', () => {
  it('rejects REJECT without comment and accepts APPROVE without comment', () => {
    expect(decisionSchema.safeParse({ action: 'REJECT' }).success).toBe(false);
    expect(decisionSchema.safeParse({ action: 'REJECT', comment: ' a ' }).success).toBe(false);
    expect(
      decisionSchema.safeParse({ action: 'REJECT', comment: 'Not enough budget' }).success,
    ).toBe(true);
    expect(decisionSchema.safeParse({ action: 'APPROVE' }).success).toBe(true);
  });
});

describe('paginationQuerySchema', () => {
  it('coerces page "2" and rejects pageSize 51', () => {
    expect(paginationQuerySchema.parse({ page: '2' })).toEqual({ page: 2, pageSize: 10 });
    expect(paginationQuerySchema.safeParse({ pageSize: '51' }).success).toBe(false);
  });
});
