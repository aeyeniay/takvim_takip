import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from './client';
import type { Meeting, CreateMeetingDTO, UpdateMeetingDTO, MeetingFilters } from '@/types/meeting';

export const meetingKeys = {
  all:    ['meetings'] as const,
  list:   (f: MeetingFilters) => ['meetings', 'list', f] as const,
  detail: (id: number) => ['meetings', 'detail', id] as const,
};

async function fetchMeetings(filters: MeetingFilters): Promise<Meeting[]> {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
  );
  const { data } = await api.get<Meeting[]>('/meetings', { params });
  return data;
}

async function createMeeting(dto: CreateMeetingDTO): Promise<Meeting> {
  const { data } = await api.post<Meeting>('/meetings', dto);
  return data;
}

async function updateMeeting(id: number, dto: UpdateMeetingDTO): Promise<Meeting> {
  const { data } = await api.put<Meeting>(`/meetings/${id}`, dto);
  return data;
}

async function deleteMeeting(id: number): Promise<void> {
  await api.delete(`/meetings/${id}`);
}

export function useMeetings(filters: MeetingFilters) {
  return useQuery({
    queryKey: meetingKeys.list(filters),
    queryFn: () => fetchMeetings(filters),
  });
}

export function useCreateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMeeting,
    onSuccess: () => qc.invalidateQueries({ queryKey: meetingKeys.all }),
  });
}

export function useUpdateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateMeetingDTO }) => updateMeeting(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: meetingKeys.all }),
  });
}

export function useDeleteMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMeeting,
    onSuccess: () => qc.invalidateQueries({ queryKey: meetingKeys.all }),
  });
}
