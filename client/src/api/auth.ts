import api from './client';
import { LoginRequest, RegisterRequest, AuthResponse, User } from '@/types/user';

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await api.post('/auth/login', data);
  return res.data;
}

export async function register(data: RegisterRequest): Promise<{ user: User; message: string }> {
  const res = await api.post('/auth/register', data);
  return res.data;
}

export async function getMe(): Promise<User> {
  const res = await api.get('/auth/me');
  return res.data;
}

// Admin
export async function getUsers(): Promise<User[]> {
  const res = await api.get('/auth/admin/users');
  return res.data;
}

export async function approveUser(id: number): Promise<User> {
  const res = await api.put(`/auth/admin/users/${id}/approve`);
  return res.data;
}

export async function rejectUser(id: number): Promise<User> {
  const res = await api.put(`/auth/admin/users/${id}/reject`);
  return res.data;
}

export async function deleteUser(id: number): Promise<void> {
  await api.delete(`/auth/admin/users/${id}`);
}

export async function toggleAdmin(id: number, isAdmin: boolean): Promise<User> {
  const res = await api.put(`/auth/admin/users/${id}/toggle-admin`, { is_admin: isAdmin });
  return res.data;
}

export async function updateUserRole(id: number, role: 'viewer' | 'editor'): Promise<User> {
  const res = await api.put(`/auth/admin/users/${id}/role`, { role });
  return res.data;
}

export async function updateUserViewGroup(id: number, viewGroup: number): Promise<User> {
  const res = await api.put(`/auth/admin/users/${id}/view-group`, { view_group: viewGroup });
  return res.data;
}

export async function adminResetPassword(id: number, password: string): Promise<User> {
  const res = await api.put(`/auth/admin/users/${id}/reset-password`, { password });
  return res.data;
}

export async function changePassword(password: string): Promise<User> {
  const res = await api.put('/auth/change-password', { password });
  return res.data;
}

export async function forgotPassword(username: string): Promise<{ message: string }> {
  const res = await api.post('/auth/forgot-password', { username });
  return res.data;
}

export interface ResetRequest {
  id: number;
  user_id: number;
  username: string;
  display_name: string;
  created_at: string;
}

export async function getResetRequests(): Promise<ResetRequest[]> {
  const res = await api.get('/auth/admin/reset-requests');
  return res.data;
}

export async function resolveResetRequest(id: number): Promise<void> {
  await api.put(`/auth/admin/reset-requests/${id}/resolve`);
}
