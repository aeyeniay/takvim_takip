import { z } from 'zod';

const participantSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['kisi', 'kurum', 'ulke', 'organizasyon']).default('kurum'),
});

// Eski kategori değerlerini yenilere dönüştür
function migrateCategory(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const map: Record<string, string> = {
    toplanti:       'toplanti_diyalog',
    ikili_gorusme:  'toplanti_diyalog',
    zirve:          'zirve_kongre',
    konferans:      'konferans_forum',
    forum:          'konferans_forum',
    cop_toplantisi: 'iklim_haftasi',
    resmi_ziyaret:  'program_etkinlik',
  };
  return map[val] !== undefined ? map[val] : val;
}

const VALID_CATEGORIES = [
  'konferans_forum',
  'zirve_kongre',
  'toplanti_diyalog',
  'iklim_haftasi',
  'program_etkinlik',
  'resmi_tatil',
  'diger',
] as const;

const categoryField = z.preprocess(migrateCategory, z.enum(VALID_CATEGORIES));

export const createEventSchema = z.object({
  title:               z.string().min(1, 'Başlık zorunludur'),
  start_date:          z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date:            z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category:            categoryField.default('toplanti_diyalog'),
  city:                z.string().optional().nullable(),
  country:             z.string().optional().nullable(),
  participation_level: z.string().optional().nullable(),
  status:              z.enum(['kesin', 'taslak', 'teyit_bekliyor']).default('taslak'),
  color:               z.string().optional().nullable(),
  description:         z.string().optional().nullable(),
  document_links:      z.array(z.string()).optional().default([]),
  view_preference:     z.enum(['yearly_only', 'monthly_only', 'both']).default('both'),
  follow_up_notes:     z.string().optional().nullable(),
  participants:        z.array(participantSchema).optional().default([]),
});

export const updateEventSchema = z.object({
  title:               z.string().min(1).optional(),
  start_date:          z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  end_date:            z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category:            categoryField.optional(),
  city:                z.string().optional().nullable(),
  country:             z.string().optional().nullable(),
  participation_level: z.string().optional().nullable(),
  status:              z.enum(['kesin', 'taslak', 'teyit_bekliyor']).optional(),
  color:               z.string().optional().nullable(),
  description:         z.string().optional().nullable(),
  document_links:      z.array(z.string()).optional(),
  view_preference:     z.enum(['yearly_only', 'monthly_only', 'both']).optional(),
  follow_up_notes:     z.string().optional().nullable(),
  participants:        z.array(participantSchema).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
