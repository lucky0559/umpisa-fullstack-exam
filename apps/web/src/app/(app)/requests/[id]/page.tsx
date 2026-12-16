'use client';

import { useParams } from 'next/navigation';
import { ErrorState } from '@/components/common/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { CancelRequestButton } from '@/features/requests/cancel-request-button';
import { useRequest } from '@/features/requests/hooks';
import { RequestDetailView } from '@/features/requests/request-detail-view';

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const query = useRequest(id);

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton className="h-96 w-full" />;
  return (
    <RequestDetailView
      request={query.data}
      actions={query.data.canCancel ? <CancelRequestButton id={id} /> : undefined}
    />
  );
}
