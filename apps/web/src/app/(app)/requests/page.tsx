'use client';

import { FilePlus } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { Pagination } from '@/components/common/pagination';
import { Button } from '@/components/ui/button';
import { PAGE_SIZE } from '@pirma/shared';
import { RequestFilters } from '@/features/requests/request-filters';
import { RequestTable } from '@/features/requests/request-table';
import { useRequests } from '@/features/requests/hooks';
import { useRequestFilters } from '@/features/requests/use-request-filters';

function MyRequests() {
  const { filters, setFilters } = useRequestFilters();
  const query = useRequests({ ...filters, pageSize: PAGE_SIZE.default });
  const filtered = Boolean(filters.status || filters.type);

  return (
    <>
      <RequestFilters />
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <>
          <RequestTable
            data={query.data?.items}
            isLoading={query.isPending}
            emptyState={
              <EmptyState
                icon={FilePlus}
                title={filtered ? 'No requests match these filters' : 'No requests yet'}
                description={
                  filtered
                    ? 'Try clearing a filter.'
                    : 'File a leave or expense request to get started.'
                }
                action={
                  !filtered && (
                    <Button asChild>
                      <Link href="/requests/new">New request</Link>
                    </Button>
                  )
                }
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

export default function RequestsPage() {
  return (
    <>
      <PageHeader
        title="My Requests"
        description="Everything you have filed, and where it stands."
        actions={
          <Button asChild>
            <Link href="/requests/new">New request</Link>
          </Button>
        }
      />
      <Suspense fallback={null}>
        <MyRequests />
      </Suspense>
    </>
  );
}
