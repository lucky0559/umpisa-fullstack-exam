'use client';

import {
  REQUEST_STATUSES,
  REQUEST_TYPES,
  type RequestStatus,
  type RequestType,
} from '@pirma/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

export interface RequestFilterValues {
  status?: RequestStatus;
  type?: RequestType;
  page: number;
}

function parseEnum<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return allowed.find((a) => a === value);
}

/** Filters live in the URL, so they survive reloads and can be shared. Invalid values are dropped. */
export function useRequestFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const pageParam = Number(params.get('page'));
  const filters: RequestFilterValues = {
    status: parseEnum(params.get('status'), REQUEST_STATUSES),
    type: parseEnum(params.get('type'), REQUEST_TYPES),
    page: Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1,
  };
  const { status, type, page } = filters;

  const setFilters = useCallback(
    (patch: Partial<RequestFilterValues>) => {
      const next = { status, type, page, ...patch };
      if (('status' in patch || 'type' in patch) && !('page' in patch)) next.page = 1;

      const qs = new URLSearchParams();
      if (next.status) qs.set('status', next.status);
      if (next.type) qs.set('type', next.type);
      if (next.page > 1) qs.set('page', String(next.page));
      const query = qs.toString();
      router.replace(query ? `?${query}` : pathname);
    },
    [router, pathname, status, type, page],
  );

  return { filters, setFilters };
}
