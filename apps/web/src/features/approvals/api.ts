import type {
  DecisionInput,
  ListRequestsQuery,
  Paginated,
  RequestDetail,
  RequestSummary,
} from '@pirma/shared';
import { api } from '@/lib/api';

export async function listApprovals(q: ListRequestsQuery): Promise<Paginated<RequestSummary>> {
  const { data } = await api.get<Paginated<RequestSummary>>('/approvals', { params: q });
  return data;
}

export async function decide(id: string, input: DecisionInput): Promise<RequestDetail> {
  const { data } = await api.post<RequestDetail>(`/requests/${id}/decision`, input);
  return data;
}
