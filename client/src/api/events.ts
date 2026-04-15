import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from './client';
import type { Event, CreateEventDTO, UpdateEventDTO, EventFilters } from '@/types/event';

// Keys
export const eventKeys = {
  all:     ['events'] as const,
  list:    (f: EventFilters) => ['events', 'list', f] as const,
  detail:  (id: number) => ['events', 'detail', id] as const,
  months:  (year: number) => ['events', 'months', year] as const,
  meta:    (type: string) => ['meta', type] as const,
};

// API calls
async function fetchEvents(filters: EventFilters): Promise<Event[]> {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
  );
  const { data } = await api.get<Event[]>('/events', { params });
  return data;
}

async function fetchEvent(id: number): Promise<Event> {
  const { data } = await api.get<Event>(`/events/${id}`);
  return data;
}

async function createEvent(dto: CreateEventDTO): Promise<Event> {
  const { data } = await api.post<Event>('/events', dto);
  return data;
}

async function updateEvent(id: number, dto: UpdateEventDTO): Promise<Event> {
  const { data } = await api.put<Event>(`/events/${id}`, dto);
  return data;
}

async function deleteEvent(id: number): Promise<void> {
  await api.delete(`/events/${id}`);
}

async function fetchMonthSummary(year: number): Promise<Record<string, number>> {
  const { data } = await api.get<Record<string, number>>(`/events/months/${year}`);
  return data;
}

async function fetchCountries(): Promise<string[]> {
  const { data } = await api.get<string[]>('/meta/countries');
  return data;
}

async function fetchParticipants(): Promise<string[]> {
  const { data } = await api.get<string[]>('/meta/participants');
  return data;
}

// Hooks
export function useEvents(filters: EventFilters) {
  return useQuery({
    queryKey: eventKeys.list(filters),
    queryFn: () => fetchEvents(filters),
  });
}

export function useEvent(id: number | null) {
  return useQuery({
    queryKey: eventKeys.detail(id!),
    queryFn: () => fetchEvent(id!),
    enabled: id !== null,
  });
}

export function useMonthSummary(year: number) {
  return useQuery({
    queryKey: eventKeys.months(year),
    queryFn: () => fetchMonthSummary(year),
  });
}

export function useCountries() {
  return useQuery({
    queryKey: eventKeys.meta('countries'),
    queryFn: fetchCountries,
    staleTime: 60_000,
  });
}

export function useParticipantSuggestions() {
  return useQuery({
    queryKey: eventKeys.meta('participants'),
    queryFn: fetchParticipants,
    staleTime: 60_000,
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createEvent,
    onSuccess: () => qc.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateEventDTO }) => updateEvent(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteEvent,
    onSuccess: () => qc.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export function buildExportUrl(type: 'yearly' | 'monthly' | 'list' | 'weekly', params: Record<string, string> = {}): string {
  const qs = new URLSearchParams(params).toString();
  return `/api/export/excel/${type}${qs ? '?' + qs : ''}`;
}

/** Auth header ile Excel indir (blob olarak) */
export async function downloadExcel(type: 'yearly' | 'monthly' | 'list' | 'weekly', params: Record<string, string> = {}): Promise<void> {
  const qs = new URLSearchParams(params).toString();
  const url = `/export/excel/${type}${qs ? '?' + qs : ''}`;
  const res = await api.get(url, { responseType: 'blob' });

  const contentDisposition = res.headers['content-disposition'] || '';
  const match = contentDisposition.match(/filename="?([^"]+)"?/);
  const filename = match?.[1] || `takvim_${type}.xlsx`;

  const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
