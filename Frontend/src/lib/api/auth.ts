import { api } from '@/lib/api';
import type { LoginResponse } from '@/types';

export async function loginApi(username: string, password: string) {
  const { data } = await api.post<LoginResponse>('/auth/login', {
    username,
    password,
  });
  return data;
}

export async function logoutApi() {
  await api.post('/auth/logout');
}