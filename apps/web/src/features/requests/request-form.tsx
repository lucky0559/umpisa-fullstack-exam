'use client';

import {
  EXPENSE_CATEGORIES,
  LEAVE_TYPES,
  countLeaveDays,
  createRequestSchema,
  isIsoDate,
  requiredApprovalLevels,
  toCentavos,
  type CreateRequestInput,
  type ExpenseCategory,
  type LeaveType,
} from '@pirma/shared';
import { useForm, useStore } from '@tanstack/react-form';
import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import type { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { label, workingDays } from '@/lib/format';

interface FormValues {
  type: 'LEAVE' | 'EXPENSE';
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  expenseCategory: ExpenseCategory;
  amount: string;
  reason: string;
}

const DEFAULTS: FormValues = {
  type: 'LEAVE',
  leaveType: 'VACATION',
  startDate: '',
  endDate: '',
  expenseCategory: 'TRANSPORT',
  amount: '',
  reason: '',
};

const AMOUNT_SHAPE = /^\d{1,6}(\.\d{1,2})?$/;

function toPayload(v: FormValues) {
  return v.type === 'LEAVE'
    ? {
        type: 'LEAVE',
        leaveType: v.leaveType,
        startDate: v.startDate,
        endDate: v.endDate,
        reason: v.reason,
      }
    : { type: 'EXPENSE', expenseCategory: v.expenseCategory, amount: v.amount, reason: v.reason };
}

/** Live preview of what the shared policy will do, before the user submits. */
function preview(v: FormValues): { days: number; levels: 1 | 2 } {
  if (v.type === 'LEAVE') {
    const valid = isIsoDate(v.startDate) && isIsoDate(v.endDate);
    const days = valid ? countLeaveDays(v.startDate, v.endDate) : 0;
    return { days, levels: requiredApprovalLevels({ type: 'LEAVE', days }) };
  }
  const centavos = AMOUNT_SHAPE.test(v.amount) ? toCentavos(v.amount) : 0;
  return { days: 0, levels: requiredApprovalLevels({ type: 'EXPENSE', amountCentavos: centavos }) };
}

export function RequestForm({
  onSubmit,
  isSubmitting,
  serverErrors,
}: {
  onSubmit: (input: CreateRequestInput) => void;
  isSubmitting: boolean;
  serverErrors?: ApiError['errors'];
}) {
  const form = useForm({
    defaultValues: DEFAULTS,
    validators: {
      onSubmit: ({ value }) => {
        const result = createRequestSchema.safeParse(toPayload(value));
        if (result.success) return undefined;
        const fields: Record<string, string> = {};
        for (const issue of result.error.issues) fields[String(issue.path[0])] ??= issue.message;
        return { fields };
      },
    },
    onSubmit: ({ value }) => onSubmit(createRequestSchema.parse(toPayload(value))),
  });
  const type = useStore(form.store, (s) => s.values.type);

  const errorFor = (name: string, local: unknown): string | undefined =>
    (typeof local === 'string' ? local : undefined) ??
    serverErrors?.find((e) => e.path === name)?.message;

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div role="group" aria-label="Request type" className="inline-flex rounded-lg border p-1">
        {(['LEAVE', 'EXPENSE'] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={type === t}
            onClick={() => form.setFieldValue('type', t)}
            className={cn(
              'min-h-10 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
              type === t
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {label(t)}
          </button>
        ))}
      </div>

      {type === 'LEAVE' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="leaveType">
            {(f) => (
              <FormField
                label="Leave type"
                htmlFor="leaveType"
                error={errorFor('leaveType', f.state.meta.errors[0])}
              >
                <NativeSelect
                  value={f.state.value}
                  onChange={(e) => f.handleChange(e.target.value as LeaveType)}
                >
                  {LEAVE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {label(t)}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
            )}
          </form.Field>
          <div className="hidden sm:block" />
          <form.Field name="startDate">
            {(f) => (
              <FormField
                label="Start date"
                htmlFor="startDate"
                error={errorFor('startDate', f.state.meta.errors[0])}
              >
                <Input
                  type="date"
                  value={f.state.value}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field name="endDate">
            {(f) => (
              <FormField
                label="End date"
                htmlFor="endDate"
                error={errorFor('endDate', f.state.meta.errors[0])}
              >
                <Input
                  type="date"
                  min={form.getFieldValue('startDate') || undefined}
                  value={f.state.value}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </FormField>
            )}
          </form.Field>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="expenseCategory">
            {(f) => (
              <FormField
                label="Category"
                htmlFor="expenseCategory"
                error={errorFor('expenseCategory', f.state.meta.errors[0])}
              >
                <NativeSelect
                  value={f.state.value}
                  onChange={(e) => f.handleChange(e.target.value as ExpenseCategory)}
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {label(c)}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
            )}
          </form.Field>
          <form.Field name="amount">
            {(f) => (
              <FormField
                label="Amount"
                htmlFor="amount"
                hint="In Philippine pesos (₱1.00 to ₱100,000.00)"
                error={errorFor('amount', f.state.meta.errors[0])}
              >
                <Input
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="1250.50"
                  value={f.state.value}
                  onChange={(e) => f.handleChange(e.target.value)}
                />
              </FormField>
            )}
          </form.Field>
        </div>
      )}

      <form.Field name="reason">
        {(f) => (
          <FormField
            label="Reason"
            htmlFor="reason"
            hint="5 to 500 characters"
            error={errorFor('reason', f.state.meta.errors[0])}
          >
            <Textarea
              rows={4}
              value={f.state.value}
              onChange={(e) => f.handleChange(e.target.value)}
            />
          </FormField>
        )}
      </form.Field>

      <form.Subscribe selector={(s) => s.values}>
        {(values) => {
          const { days, levels } = preview(values);
          return (
            <div className="space-y-1 rounded-lg bg-muted/60 p-3 text-sm">
              {values.type === 'LEAVE' && days > 0 && <p>{workingDays(days)}</p>}
              <p>
                Approval path: <strong>{levels === 2 ? 'Manager → HR/Finance' : 'Manager'}</strong>
              </p>
            </div>
          );
        }}
      </form.Subscribe>

      <Button type="submit" className="min-h-11" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting…' : 'Submit request'}
      </Button>
    </form>
  );
}
