import { z } from 'zod';

export const createMeetingSchema = z.object({
  title: z.string().min(1, 'Başlık zorunludur'),
  date:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tarih formatı: YYYY-MM-DD'),
  time:  z.string().regex(/^\d{2}:\d{2}$/, 'Saat formatı: HH:MM').optional().nullable(),
  note:  z.string().optional().nullable(),
});

export const updateMeetingSchema = z.object({
  title: z.string().min(1).optional(),
  date:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time:  z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
  note:  z.string().optional().nullable(),
});

export type CreateMeetingInput = z.infer<typeof createMeetingSchema>;
export type UpdateMeetingInput = z.infer<typeof updateMeetingSchema>;
