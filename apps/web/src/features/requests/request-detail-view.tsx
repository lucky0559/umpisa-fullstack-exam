import { formatPHP, type RequestDetail } from '@pirma/shared';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/components/common/status-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime, formatIsoDate, label, workingDays } from '@/lib/format';
import { StatusTimeline } from './status-timeline';

function Field({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

export function RequestDetailView({
  request,
  actions,
}: {
  request: RequestDetail;
  actions?: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{request.reference}</h1>
          <p className="text-muted-foreground">{request.title}</p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <Card>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field term="Type">{label(request.type)}</Field>
            <Field term="Requester">{request.requester.name}</Field>
            {request.type === 'LEAVE' ? (
              <>
                <Field term="Leave type">{label(request.leaveType ?? '')}</Field>
                <Field term="Dates">
                  {request.startDate && request.endDate
                    ? `${formatIsoDate(request.startDate)} – ${formatIsoDate(request.endDate)}`
                    : '—'}
                </Field>
                <Field term="Length">{workingDays(request.days ?? 0)}</Field>
              </>
            ) : (
              <>
                <Field term="Category">{label(request.expenseCategory ?? '')}</Field>
                <Field term="Amount">{request.amount ? formatPHP(request.amount) : '—'}</Field>
              </>
            )}
            <Field term="Filed">{formatDateTime(request.createdAt)}</Field>
            {request.status === 'PENDING' && (
              <Field term="Progress">
                Level {request.currentLevel} of {request.totalLevels}
              </Field>
            )}
          </dl>
          <div className="mt-4 border-t pt-4">
            <p className="text-sm text-muted-foreground">Reason</p>
            <p className="whitespace-pre-wrap">{request.reason}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Approval history</CardTitle>
        </CardHeader>
        <CardContent>
          <StatusTimeline request={request} />
        </CardContent>
      </Card>

      {actions}
    </div>
  );
}
