'use client';

import { notificationHref, type NotificationDto } from '@pirma/shared';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useMarkRead, useNotifications, useUnreadCount } from './hooks';
import { NotificationList } from './notification-list';

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const unread = useUnreadCount();
  const list = useNotifications(1);
  const markRead = useMarkRead();

  const count = unread.data?.count ?? 0;
  const items = (list.data?.items ?? []).slice(0, 5);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const openItem = (n: NotificationDto) => {
    if (n.readAt === null) markRead.mutate(n.id);
    setOpen(false);
    router.push(notificationHref(n));
  };

  return (
    <div ref={root} className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="relative size-11"
        aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        <Bell aria-hidden />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white"
          >
            {count > 9 ? '9+' : count}
          </span>
        )}
      </Button>

      {open && (
        <div
          role="region"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10"
        >
          <div className="border-b px-3 py-2 text-sm font-medium">Notifications</div>
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {list.isPending ? 'Loading…' : "You're all caught up"}
            </p>
          ) : (
            <NotificationList items={items} onOpen={openItem} />
          )}
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t px-3 py-3 text-center text-sm font-medium hover:bg-muted"
          >
            View all
          </Link>
        </div>
      )}
    </div>
  );
}
