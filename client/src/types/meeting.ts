export interface Meeting {
  id: number;
  title: string;
  date: string;        // YYYY-MM-DD
  time: string | null;  // HH:MM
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
