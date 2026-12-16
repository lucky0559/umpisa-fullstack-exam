import type { NotificationDto, Paginated } from '@pirma/shared';
import { api } from '@/lib/api';

export async function listNotifications(
  page: number,
  pageSize = 10,
): Promise<Paginated<NotificationDto>> {
  const { data } = await api.get<Paginated<NotificationDto>>('/notifications', {
    params: { page, pageSize },
  });
  return data;
}

export async function unreadCount(): Promise<{ count: number }> {
  const { data } = await api.get<{ count: number }>('/notifications/unread-count');
  return data;
}

export async function markRead(id: string): Promise<NotificationDto> {
  const { data } = await api.patch<NotificationDto>(`/notifications/${id}/read`);
  return data;
}

export async function markAllRead(): Promise<{ updated: number }> {
  const { data } = await api.post<{ updated: number }>('/notifications/read-all');
  return data;
}
