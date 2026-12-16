import Link from 'next/link';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[] | undefined;
  isLoading: boolean;
  getRowKey: (row: T) => string;
  getRowHref?: (row: T) => string;
  emptyState: ReactNode;
}

const SKELETON_ROWS = 5;

export function DataTable<T>({
  columns,
  data,
  isLoading,
  getRowKey,
  getRowHref,
  emptyState,
}: DataTableProps<T>) {
  if (!isLoading && data && data.length === 0) return <>{emptyState}</>;

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.id} className={c.className}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading || !data
            ? Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <TableRow key={i}>
                  {columns.map((c) => (
                    <TableCell key={c.id} className={c.className}>
                      <Skeleton className="h-4 w-full max-w-32" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : data.map((row) => (
                <TableRow key={getRowKey(row)}>
                  {columns.map((c, i) => (
                    <TableCell key={c.id} className={c.className}>
                      {i === 0 && getRowHref ? (
                        <Link
                          href={getRowHref(row)}
                          className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                        >
                          {c.cell(row)}
                        </Link>
                      ) : (
                        c.cell(row)
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}
