import type {
  CreateRequestInput,
  ListRequestsQuery,
  Paginated,
  RequestDetail,
  RequestSummary,
} from '@pirma/shared';
import { api } from '@/lib/api';

export async function listRequests(q: ListRequestsQuery): Promise<Paginated<RequestSummary>> {
  const { data } = await api.get<Paginated<RequestSummary>>('/requests', { params: q });
  return data;
}

export async function getRequest(id: string): Promise<RequestDetail> {
  const { data } = await api.get<RequestDetail>(`/requests/${id}`);
  return data;
}

export async function createRequest(input: CreateRequestInput): Promise<RequestDetail> {
  const { data } = await api.post<RequestDetail>('/requests', input);
  return data;
}

export async function cancelRequest(id: string): Promise<RequestDetail> {
  const { data } = await api.post<RequestDetail>(`/requests/${id}/cancel`);
  return data;
}
