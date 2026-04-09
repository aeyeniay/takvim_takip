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
