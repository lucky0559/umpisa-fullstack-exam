import type { NotificationDto } from '@pirma/shared';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';

export function NotificationList({
  items,
  onOpen,
}: {
  items: NotificationDto[];
  onOpen: (n: NotificationDto) => void;
}) {
  return (
    <ul className="divide-y">
      {items.map((n) => {
        const unread = n.readAt === null;
        return (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => onOpen(n)}
              className="flex min-h-11 w-full items-start gap-3 px-3 py-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span
                aria-hidden
                className={cn(
                  'mt-1.5 size-2 shrink-0 rounded-full',
                  unread ? 'bg-primary' : 'bg-transparent',
                )}
              />
              <span className="min-w-0 flex-1">
                {unread && <span className="sr-only">Unread </span>}
                <span className={cn('block', unread ? 'font-semibold' : 'font-normal')}>
                  {n.title}
                </span>
                <span className="block text-sm text-muted-foreground">{n.body}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatRelative(n.createdAt)}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
