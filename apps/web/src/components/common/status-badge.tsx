import type { RequestStatus, StepStatus } from '@pirma/shared';
import {
  Ban,
  CheckCircle2,
  Clock,
  Hourglass,
  MinusCircle,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STATUS: Record<
  RequestStatus | StepStatus,
  { label: string; icon: LucideIcon; tone: string }
> = {
  PENDING: { label: 'Pending', icon: Clock, tone: 'bg-amber-100 text-amber-900' },
  WAITING: { label: 'Waiting', icon: Hourglass, tone: 'bg-slate-100 text-slate-800' },
  APPROVED: { label: 'Approved', icon: CheckCircle2, tone: 'bg-emerald-100 text-emerald-900' },
  REJECTED: { label: 'Rejected', icon: XCircle, tone: 'bg-red-100 text-red-900' },
  CANCELLED: { label: 'Cancelled', icon: Ban, tone: 'bg-slate-100 text-slate-800' },
  SKIPPED: { label: 'Skipped', icon: MinusCircle, tone: 'bg-slate-100 text-slate-700' },
};

/** Status is always icon + text, never color alone. */
export function StatusBadge({ status }: { status: RequestStatus | StepStatus }) {
  const { label, icon: Icon, tone } = STATUS[status];
  return (
    <Badge variant="outline" className={cn('gap-1 border-transparent', tone)}>
      <Icon aria-hidden className="size-3" />
      {label}
    </Badge>
  );
}
