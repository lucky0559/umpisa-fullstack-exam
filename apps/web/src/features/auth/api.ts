import type { LoginInput, UserDto } from '@pirma/shared';
import { api } from '@/lib/api';

export async function login(input: LoginInput): Promise<UserDto> {
  const { data } = await api.post<{ user: UserDto }>('/auth/login', input);
  return data.user;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

export async function fetchMe(): Promise<UserDto> {
  const { data } = await api.get<UserDto>('/auth/me');
  return data;
}
