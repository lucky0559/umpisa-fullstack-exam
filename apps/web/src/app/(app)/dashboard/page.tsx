'use client';

import { CheckCircle2, ClipboardList, Clock, XCircle } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/features/auth/auth-store';
import { useDashboardSummary } from '@/features/dashboard/hooks';
import { RequestTable } from '@/features/requests/request-table';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const query = useDashboardSummary();
  const data = query.data;
  const canApprove = user?.role === 'APPROVER' || user?.role === 'ADMIN';
  const firstName = user?.name.split(' ')[0] ?? '';

  return (
    <>
      <PageHeader
        title={`Magandang araw, ${firstName}`}
        description="Here is where your requests stand."
        actions={
          <Button asChild>
            <Link href="/requests/new">New request</Link>
          </Button>
        }
      />
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Pending"
              value={data?.myPending ?? '—'}
              icon={Clock}
              href="/requests?status=PENDING"
            />
            <StatCard
              label="Approved"
              value={data?.myApproved ?? '—'}
              icon={CheckCircle2}
              href="/requests?status=APPROVED"
            />
            <StatCard
              label="Rejected"
              value={data?.myRejected ?? '—'}
              icon={XCircle}
              href="/requests?status=REJECTED"
            />
            {canApprove && (
              <StatCard
                label="Awaiting your action"
                value={data?.awaitingMyAction ?? '—'}
                icon={ClipboardList}
                href="/approvals"
              />
            )}
          </div>

          <section aria-labelledby="recent-heading" className="space-y-3">
            <h2 id="recent-heading" className="text-lg font-semibold">
              Recent requests
            </h2>
            <RequestTable
              data={data?.recent}
              isLoading={query.isPending}
              emptyState={
                <EmptyState
                  title="No requests yet"
                  description="File a leave or expense request to get started."
                />
              }
            />
          </section>
        </div>
      )}
    </>
  );
}
