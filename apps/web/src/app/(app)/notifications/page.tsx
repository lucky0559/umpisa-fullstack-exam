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
import { usePushSubscription } from '@/features/notifications/use-push-subscription';

export default function NotificationsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const query = useNotifications(page);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const push = usePushSubscription();
  const pushStatus = push.status.data;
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
      {push.status.isError ? (
        <ErrorState error={push.status.error} onRetry={() => void push.status.refetch()} />
      ) : (
        pushStatus && (
          <div className="mb-4 space-y-2">
            {!pushStatus.supported ? (
              <p className="text-sm text-muted-foreground">
                Browser notifications are unavailable here.
              </p>
            ) : pushStatus.permission === 'denied' ? (
              <p className="text-sm text-muted-foreground">
                Notifications are blocked in browser settings.
              </p>
            ) : (
              <Button
                variant="outline"
                disabled={push.toggle.isPending}
                onClick={() => push.toggle.mutate(!pushStatus.subscribed)}
              >
                {pushStatus.subscribed
                  ? 'Disable browser notifications'
                  : 'Enable browser notifications'}
              </Button>
            )}
            {push.toggle.isError && (
              <p role="alert" className="text-sm text-destructive">
                Could not update browser notifications. Try again.
              </p>
            )}
          </div>
        )
      )}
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
