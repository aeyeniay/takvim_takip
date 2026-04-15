export type EventCategory =
  | 'konferans_forum'
  | 'zirve_kongre'
  | 'toplanti_diyalog'
  | 'iklim_haftasi'
  | 'program_etkinlik'
  | 'resmi_tatil'
  | 'diger';

export type EventStatus = 'kesin' | 'taslak' | 'teyit_bekliyor';
export type ViewPreference = 'yearly_only' | 'monthly_only' | 'both';
export type ParticipantType = 'kisi' | 'kurum' | 'ulke' | 'organizasyon';

export interface Participant {
  id: number;
  event_id: number;
  name: string;
  type: ParticipantType;
}

export interface Event {
  id: number;
  title: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  category: EventCategory;
  city: string | null;
  country: string | null;
  participation_level: string | null;
  status: EventStatus;
  color: string | null;
  description: string | null;
  document_links: string[]; // parsed from JSON
  view_preference: ViewPreference;
  follow_up_notes: string | null;
  created_at: string;
  updated_at: string;
  participants: Participant[];
}

export interface EventRow {
  id: number;
  title: string;
  start_date: string;
  end_date: string;
  category: EventCategory;
  city: string | null;
  country: string | null;
  participation_level: string | null;
  status: EventStatus;
  color: string | null;
  description: string | null;
  document_links: string; // raw JSON string
  view_preference: ViewPreference;
  follow_up_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateEventDTO {
  title: string;
  start_date: string;
  end_date: string;
  category: EventCategory;
  city?: string;
  country?: string;
  participation_level?: string;
  status: EventStatus;
  color?: string;
  description?: string;
  document_links?: string[];
  view_preference: ViewPreference;
  follow_up_notes?: string;
  participants?: Array<{ name: string; type: ParticipantType }>;
}

export type UpdateEventDTO = Partial<CreateEventDTO>;

// --- Meetings (Haftalık Program) ---

export interface Meeting {
  id: number;
  title: string;
  date: string;      // YYYY-MM-DD
  time: string | null; // HH:MM
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateMeetingDTO {
  title: string;
  date: string;
  time?: string | null;
  note?: string | null;
}

export type UpdateMeetingDTO = Partial<CreateMeetingDTO>;

export interface MeetingFilters {
  start?: string;
  end?: string;
  date?: string;
  q?: string;
}

// --- Users & Auth ---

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

export interface UserRow extends User {
  password_hash: string | null;
}

export interface LoginDTO {
  username: string;
  password: string;
  type: 'ldap' | 'local';
}

export interface RegisterDTO {
  username: string;
  password: string;
  display_name: string;
  email?: string;
}

export interface JwtPayload {
  userId: number;
  username: string;
  is_admin: number;
  is_approved: number;
}

// --- Event Filters ---

export interface EventFilters {
  year?: string;
  month?: string;
  start?: string;
  end?: string;
  category?: string;
  status?: string;
  country?: string;
  city?: string;
  level?: string;
  view?: string;
  q?: string;
}
