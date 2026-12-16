export const ROLES = ['EMPLOYEE', 'APPROVER', 'ADMIN'] as const;
export const REQUEST_TYPES = ['LEAVE', 'EXPENSE'] as const;
export const REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export const STEP_STATUSES = ['WAITING', 'PENDING', 'APPROVED', 'REJECTED', 'SKIPPED'] as const;
export const LEAVE_TYPES = ['VACATION', 'SICK', 'EMERGENCY'] as const;
export const EXPENSE_CATEGORIES = ['TRANSPORT', 'MEALS', 'SUPPLIES', 'TRAINING', 'OTHER'] as const;
export const NOTIFICATION_TYPES = [
  'APPROVAL_NEEDED',
  'REQUEST_ADVANCED',
  'REQUEST_APPROVED',
  'REQUEST_REJECTED',
  'REQUEST_CANCELLED',
] as const;

export type Role = (typeof ROLES)[number];
export type RequestType = (typeof REQUEST_TYPES)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type StepStatus = (typeof STEP_STATUSES)[number];
export type LeaveType = (typeof LEAVE_TYPES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const APPROVAL_POLICY = {
  hrReviewLeaveDaysOver: 3,
  financeReviewCentavosOver: 500_000,
} as const;
export const EXPENSE_LIMITS = { minCentavos: 100, maxCentavos: 10_000_000 } as const;
export const PAGE_SIZE = { default: 10, max: 50 } as const;
