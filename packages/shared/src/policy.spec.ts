import { requiredApprovalLevels } from './policy';

describe('requiredApprovalLevels', () => {
  it('leave up to 3 days needs 1 level, more needs 2', () => {
    expect(requiredApprovalLevels({ type: 'LEAVE', days: 3 })).toBe(1);
    expect(requiredApprovalLevels({ type: 'LEAVE', days: 4 })).toBe(2);
  });
  it('expense up to ₱5,000.00 needs 1 level, more needs 2', () => {
    expect(requiredApprovalLevels({ type: 'EXPENSE', amountCentavos: 500_000 })).toBe(1);
    expect(requiredApprovalLevels({ type: 'EXPENSE', amountCentavos: 500_001 })).toBe(2);
  });
});
