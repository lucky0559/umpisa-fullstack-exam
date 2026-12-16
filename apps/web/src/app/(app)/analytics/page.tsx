'use client';

import { REQUEST_STATUSES, formatPHP } from '@pirma/shared';
import { BadgeCheck, FileStack, Percent, Timer } from 'lucide-react';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { RequireRole } from '@/components/common/require-role';
import { StatCard } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAnalyticsOverview } from '@/features/analytics/hooks';
import { MonthlyChart } from '@/features/analytics/monthly-chart';
import { PageViewsCard } from '@/features/analytics/page-views-card';

function Overview() {
  const query = useAnalyticsOverview();
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const data = query.data;
  if (!data) return <Skeleton className="h-96 w-full" />;

  const total = Object.values(data.byStatus).reduce((a, b) => a + b, 0);
  const decided = data.byStatus.APPROVED + data.byStatus.REJECTED;
  const rate = decided === 0 ? '—' : `${Math.round((data.byStatus.APPROVED / decided) * 100)}%`;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total requests" value={total} icon={FileStack} />
        <StatCard label="Approval rate" value={rate} hint="Approved of decided" icon={Percent} />
        <StatCard
          label="Approved expenses"
          value={formatPHP(data.approvedExpenseTotal)}
          icon={BadgeCheck}
        />
        <StatCard
          label="Average decision time"
          value={data.avgDecisionHours === null ? '—' : `${data.avgDecisionHours} h`}
          icon={Timer}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Requests per month</CardTitle>
        </CardHeader>
        <CardContent>
          <MonthlyChart data={data.monthly} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>By status</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2">
            {REQUEST_STATUSES.map((s) => (
              <li key={s} className="flex items-center justify-between rounded-lg border px-3 py-2">
                <StatusBadge status={s} />
                <span className="font-semibold tabular-nums">{data.byStatus[s]}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <PageViewsCard />
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <PageHeader title="Analytics" description="How requests are flowing through the company." />
      <Overview />
    </RequireRole>
  );
}
