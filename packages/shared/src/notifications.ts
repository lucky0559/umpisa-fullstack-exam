import type { NotificationType } from './constants';

export function notificationHref(n: { type: NotificationType; requestId: string | null }): string {
  if (!n.requestId) return '/notifications';
  return n.type === 'APPROVAL_NEEDED' ? `/approvals/${n.requestId}` : `/requests/${n.requestId}`;
}
