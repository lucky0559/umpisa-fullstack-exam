'use client';

import { useParams } from 'next/navigation';
import { ErrorState } from '@/components/common/error-state';
import { RequireRole } from '@/components/common/require-role';
import { Skeleton } from '@/components/ui/skeleton';
import { DecisionPanel } from '@/features/approvals/decision-panel';
import { useRequest } from '@/features/requests/hooks';
import { RequestDetailView } from '@/features/requests/request-detail-view';

function Detail({ id }: { id: string }) {
  const query = useRequest(id);
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton className="h-96 w-full" />;
  return (
    <RequestDetailView
      request={query.data}
      actions={
        query.data.canDecide ? (
          <DecisionPanel requestId={id} />
        ) : (
          <p className="text-sm text-muted-foreground">No action needed from you.</p>
        )
      }
    />
  );
}

export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireRole roles={['APPROVER', 'ADMIN']}>
      <Detail id={id} />
    </RequireRole>
  );
}
