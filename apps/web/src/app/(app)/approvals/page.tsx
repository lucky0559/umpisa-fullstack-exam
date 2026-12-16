'use client';

import { PAGE_SIZE } from '@pirma/shared';
import { CheckCheck } from 'lucide-react';
import { Suspense } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { Pagination } from '@/components/common/pagination';
import { RequireRole } from '@/components/common/require-role';
import { useApprovals } from '@/features/approvals/hooks';
import { RequestFilters } from '@/features/requests/request-filters';
import { RequestTable } from '@/features/requests/request-table';
import { useRequestFilters } from '@/features/requests/use-request-filters';

function Queue() {
  const { filters, setFilters } = useRequestFilters();
  const query = useApprovals({
    type: filters.type,
    page: filters.page,
    pageSize: PAGE_SIZE.default,
  });

  return (
    <>
      <RequestFilters showStatus={false} />
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <>
          <RequestTable
            data={query.data?.items}
            isLoading={query.isPending}
            hrefBase="/approvals"
            showRequester
            emptyState={
              <EmptyState
                icon={CheckCheck}
                title="You're all caught up"
                description="Requests waiting for your approval will show up here."
              />
            }
          />
          {query.data && (
            <Pagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              total={query.data.total}
              onPageChange={(page) => setFilters({ page })}
            />
          )}
        </>
      )}
    </>
  );
}

export default function ApprovalsPage() {
  return (
    <RequireRole roles={['APPROVER', 'ADMIN']}>
      <PageHeader
        title="Approvals"
        description="Requests waiting for your decision, oldest first."
      />
      <Suspense fallback={null}>
        <Queue />
      </Suspense>
    </RequireRole>
  );
}
