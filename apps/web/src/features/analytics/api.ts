import type { AnalyticsOverview } from '@pirma/shared';
import { api } from '@/lib/api';

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const { data } = await api.get<AnalyticsOverview>('/analytics/overview');
  return data;
}
