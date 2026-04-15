export type AuthType = 'ldap' | 'local';
export type UserRole = 'viewer' | 'editor';

export interface User {
  id: number;
  username: string;
  display_name: string;
  email: string | null;
  title: string | null;
  department: string | null;
  company: string | null;
  auth_type: AuthType;
  is_approved: number;
  is_admin: number;
  role: UserRole;
  view_group: number; // 1 = Yıllık/Aylık/Liste, 2 = + GM Haftalık
  must_change_password: number;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  username: string;
  password: string;
  type: 'ldap' | 'local';
}

export interface RegisterRequest {
  username: string;
  password: string;
  display_name: string;
  email?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
