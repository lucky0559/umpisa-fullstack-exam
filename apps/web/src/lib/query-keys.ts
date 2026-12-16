import type { ListRequestsQuery } from '@pirma/shared';

export const queryKeys = {
  me: ['me'] as const,
  requests: {
    all: ['requests'] as const,
    list: (filters: Partial<ListRequestsQuery>) => ['requests', 'list', filters] as const,
    detail: (id: string) => ['requests', 'detail', id] as const,
  },
  approvals: {
    all: ['approvals'] as const,
    list: (filters: Partial<ListRequestsQuery>) => ['approvals', 'list', filters] as const,
  },
  dashboard: ['dashboard'] as const,
  notifications: {
    all: ['notifications'] as const,
    list: (page: number) => ['notifications', 'list', page] as const,
    unread: ['notifications', 'unread'] as const,
  },
  analytics: {
    overview: ['analytics', 'overview'] as const,
    pageViews: (days: number) => ['analytics', 'page-views', days] as const,
  },
};
