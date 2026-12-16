'use client';

import { notificationHref, type NotificationDto } from '@pirma/shared';
import { BellOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PageHeader } from '@/components/common/page-header';
import { Pagination } from '@/components/common/pagination';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMarkAllRead, useMarkRead, useNotifications } from '@/features/notifications/hooks';
import { NotificationList } from '@/features/notifications/notification-list';

export default function NotificationsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const query = useNotifications(page);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const hasUnread = query.data?.items.some((n) => n.readAt === null) ?? false;

  const open = (n: NotificationDto) => {
    if (n.readAt === null) markRead.mutate(n.id);
    router.push(notificationHref(n));
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Updates on requests you filed and requests waiting for you."
        actions={
          <Button
            variant="outline"
            disabled={!hasUnread || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            Mark all as read
          </Button>
        }
      />
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <Skeleton className="h-64 w-full" />
      ) : query.data.items.length === 0 ? (
        <EmptyState icon={BellOff} title="No notifications yet" />
      ) : (
        <>
          <div className="rounded-lg border bg-background">
            <NotificationList items={query.data.items} onOpen={open} />
          </div>
          <Pagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onPageChange={setPage}
          />
        </>
      )}
    </>
  );
}
