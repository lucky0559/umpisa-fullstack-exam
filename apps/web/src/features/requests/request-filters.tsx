'use client';

import { REQUEST_STATUSES, REQUEST_TYPES } from '@pirma/shared';
import { FormField } from '@/components/common/form-field';
import { NativeSelect } from '@/components/ui/native-select';
import { label } from '@/lib/format';
import { useRequestFilters } from './use-request-filters';

export function RequestFilters({ showStatus = true }: { showStatus?: boolean }) {
  const { filters, setFilters } = useRequestFilters();
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      {showStatus && (
        <div className="w-44">
          <FormField label="Status" htmlFor="filter-status">
            <NativeSelect
              value={filters.status ?? ''}
              onChange={(e) =>
                setFilters({ status: (e.target.value || undefined) as typeof filters.status })
              }
            >
              <option value="">All statuses</option>
              {REQUEST_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      )}
      <div className="w-44">
        <FormField label="Type" htmlFor="filter-type">
          <NativeSelect
            value={filters.type ?? ''}
            onChange={(e) =>
              setFilters({ type: (e.target.value || undefined) as typeof filters.type })
            }
          >
            <option value="">All types</option>
            {REQUEST_TYPES.map((t) => (
              <option key={t} value={t}>
                {label(t)}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
    </div>
  );
}
