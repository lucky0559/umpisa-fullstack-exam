import { APPROVAL_POLICY } from './constants';

export type ApprovalInput =
  { type: 'LEAVE'; days: number } | { type: 'EXPENSE'; amountCentavos: number };

export function requiredApprovalLevels(input: ApprovalInput): 1 | 2 {
  const needsSecond =
    input.type === 'LEAVE'
      ? input.days > APPROVAL_POLICY.hrReviewLeaveDaysOver
      : input.amountCentavos > APPROVAL_POLICY.financeReviewCentavosOver;
  return needsSecond ? 2 : 1;
}
