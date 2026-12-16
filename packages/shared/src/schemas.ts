import { z } from 'zod';

export const pushEndpointSchema = z.object({ endpoint: z.url().max(2048) });
export const pushSubscriptionSchema = pushEndpointSchema.extend({
  keys: z.object({ p256dh: z.string().min(1).max(128), auth: z.string().min(1).max(64) }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export const pageViewSchema = z.object({ path: z.string().startsWith('/').max(200) });
export const pageViewDaysSchema = z.coerce
  .number()
  .pipe(z.union([z.literal(7), z.literal(30)]))
  .default(30);
import {
  EXPENSE_CATEGORIES,
  EXPENSE_LIMITS,
  LEAVE_TYPES,
  REQUEST_STATUSES,
  REQUEST_TYPES,
  PAGE_SIZE,
} from './constants';
import { countLeaveDays, isIsoDate } from './dates';
import { toCentavos } from './money';

const reason = z.string().trim().min(5, 'Reason must be at least 5 characters').max(500);
const isoDate = z.string().refine(isIsoDate, 'Use a valid date (YYYY-MM-DD)');

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email')),
  password: z.string().min(1, 'Password is required'),
});

const amount = z
  .string()
  .regex(/^\d{1,6}(\.\d{1,2})?$/, 'Enter an amount like 1250.50')
  .refine((v) => {
    const c = toCentavos(v);
    return c >= EXPENSE_LIMITS.minCentavos && c <= EXPENSE_LIMITS.maxCentavos;
  }, 'Amount must be between ₱1.00 and ₱100,000.00')
  .transform((v) => (toCentavos(v) / 100).toFixed(2));

const leaveRequest = z
  .object({
    type: z.literal('LEAVE'),
    leaveType: z.enum(LEAVE_TYPES),
    startDate: isoDate,
    endDate: isoDate,
    reason,
  })
  .superRefine((v, ctx) => {
    if (v.endDate < v.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be on or after start date',
      });
    } else if (countLeaveDays(v.startDate, v.endDate) < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'Leave must include at least one working day',
      });
    }
  });

const expenseRequest = z.object({
  type: z.literal('EXPENSE'),
  expenseCategory: z.enum(EXPENSE_CATEGORIES),
  amount,
  reason,
});

export const createRequestSchema = z.discriminatedUnion('type', [leaveRequest, expenseRequest]);

export const decisionSchema = z
  .object({
    action: z.enum(['APPROVE', 'REJECT']),
    comment: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.action !== 'REJECT' || (v.comment?.length ?? 0) >= 3, {
    path: ['comment'],
    message: 'A comment of at least 3 characters is required to reject',
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(PAGE_SIZE.max).default(PAGE_SIZE.default),
});

export const listRequestsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(REQUEST_STATUSES).optional(),
  type: z.enum(REQUEST_TYPES).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type DecisionInput = z.infer<typeof decisionSchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
