'use client';

import { formatPHP, type RequestSummary } from '@pirma/shared';
import type { ReactNode } from 'react';
import { DataTable, type Column } from '@/components/common/data-table';
import { StatusBadge } from '@/components/common/status-badge';
import { formatDateTime, label, workingDays } from '@/lib/format';

export function RequestTable({
  data,
  isLoading,
  emptyState,
  hrefBase = '/requests',
  showRequester = false,
}: {
  data: RequestSummary[] | undefined;
  isLoading: boolean;
  emptyState: ReactNode;
  hrefBase?: '/requests' | '/approvals';
  showRequester?: boolean;
}) {
  const columns: Column<RequestSummary>[] = [
    { id: 'reference', header: 'Reference', cell: (r) => r.reference },
    ...(showRequester
      ? [{ id: 'requester', header: 'Requester', cell: (r: RequestSummary) => r.requester.name }]
      : []),
    { id: 'type', header: 'Type', cell: (r) => label(r.type) },
    { id: 'details', header: 'Details', cell: (r) => r.title },
    {
      id: 'amount',
      header: 'Amount / Days',
      className: 'text-right tabular-nums',
      cell: (r) => (r.amount ? formatPHP(r.amount) : workingDays(r.days ?? 0)),
    },
    { id: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { id: 'filed', header: 'Filed', cell: (r) => formatDateTime(r.createdAt) },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      isLoading={isLoading}
      getRowKey={(r) => r.id}
      getRowHref={(r) => `${hrefBase}/${r.id}`}
      emptyState={emptyState}
    />
  );
}
