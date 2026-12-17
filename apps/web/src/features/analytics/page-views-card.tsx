'use client';

import type { PageViewStats } from '@pirma/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DataTable } from '@/components/common/data-table';
import { ErrorState } from '@/components/common/error-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';

export function PageViewsCard() {
  const [days, setDays] = useState<7 | 30>(30);
  const query = useQuery({
    queryKey: queryKeys.analytics.pageViews(days),
    queryFn: async () =>
      (await api.get<PageViewStats>('/analytics/page-views', { params: { days } })).data,
    // Keep the old range on screen while the new one loads, so the card doesn't collapse and jump.
    placeholderData: keepPreviousData,
  });
  const rows = query.data?.byPath;

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>Page views</CardTitle>
        <div role="group" aria-label="Page view date range" className="flex gap-2">
          {([7, 30] as const).map((range) => (
            <Button
              key={range}
              type="button"
              variant={range === days ? 'default' : 'outline'}
              aria-pressed={range === days}
              onClick={() => setDays(range)}
            >
              Last {range} days
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent
        className={cn('space-y-4 transition-opacity', query.isPlaceholderData && 'opacity-60')}
        aria-busy={query.isPlaceholderData}
      >
        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <>
            {!!rows?.length && (
              <div className="hidden h-72 min-w-0 sm:block" aria-hidden>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows} layout="vertical" margin={{ right: 12 }}>
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="path" width={135} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="views" name="Views" fill="#475569" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <DataTable
              columns={[
                {
                  id: 'path',
                  header: 'Path',
                  cell: (row) => <span className="break-all">{row.path}</span>,
                  className: 'whitespace-normal',
                },
                { id: 'views', header: 'Views', cell: (row) => row.views },
                { id: 'users', header: 'Unique users', cell: (row) => row.uniqueUsers },
              ]}
              data={rows}
              isLoading={query.isPending}
              getRowKey={(row) => row.path}
              emptyState={
                <p className="text-sm text-muted-foreground">No page views in this period.</p>
              }
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
