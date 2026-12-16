import type { RequestDetail } from '@pirma/shared';
import { StatusBadge } from '@/components/common/status-badge';
import { formatDateTime } from '@/lib/format';

export function StatusTimeline({ request }: { request: RequestDetail }) {
  return (
    <ol className="space-y-4 border-l pl-5">
      <li className="relative">
        <span
          aria-hidden
          className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-primary"
        />
        <p className="font-medium">Filed by {request.requester.name}</p>
        <p className="text-sm text-muted-foreground">{formatDateTime(request.createdAt)}</p>
      </li>
      {request.steps.map((step) => (
        <li key={step.level} className="relative">
          <span
            aria-hidden
            className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-muted-foreground/50"
          />
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">
              Level {step.level} · {step.approver.name}
            </p>
            <StatusBadge status={step.status} />
          </div>
          {step.comment && <p className="mt-1 text-sm">&ldquo;{step.comment}&rdquo;</p>}
          {step.decidedAt && (
            <p className="text-sm text-muted-foreground">{formatDateTime(step.decidedAt)}</p>
          )}
        </li>
      ))}
      {request.status === 'CANCELLED' && (
        <li className="relative">
          <span
            aria-hidden
            className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-slate-400"
          />
          <p className="font-medium">Cancelled</p>
          {request.decidedAt && (
            <p className="text-sm text-muted-foreground">{formatDateTime(request.decidedAt)}</p>
          )}
        </li>
      )}
    </ol>
  );
}
