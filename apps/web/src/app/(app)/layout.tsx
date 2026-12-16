'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { ErrorState } from '@/components/common/error-state';
import { AppShell } from '@/components/layout/app-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageViewTracking } from '@/features/analytics/use-page-view-tracking';
import { useMe } from '@/features/auth/hooks';
import { ApiError } from '@/lib/api-client';

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const me = useMe();
  const expired = me.error instanceof ApiError && me.error.status === 401;
  usePageViewTracking(me.isError ? undefined : me.data?.id);

  useEffect(() => {
    if (expired) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [expired, pathname, router]);

  if (me.isError && !expired) {
    return (
      <div className="p-8">
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      </div>
    );
  }
  if (!me.data) {
    return (
      <div className="space-y-4 p-8" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}
