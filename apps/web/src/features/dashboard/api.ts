import type { DashboardSummary } from '@pirma/shared';
import { api } from '@/lib/api';

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await api.get<DashboardSummary>('/dashboard/summary');
  return data;
}
