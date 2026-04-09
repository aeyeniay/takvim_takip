import type { EventCategory, EventStatus } from '@/types/event';

export const CATEGORIES: Array<{ value: EventCategory; label: string; color: string }> = [
  { value: 'konferans_forum',   label: 'Konferans / Forum',                color: '#0072B2' }, // Okabe-Ito mavi
  { value: 'zirve_kongre',      label: 'Zirve / Kongre / Genel Kurul',     color: '#D55E00' }, // Okabe-Ito vermilyon
  { value: 'toplanti_diyalog',  label: 'Toplantı / Diyalog',               color: '#E69F00' }, // Okabe-Ito amber
  { value: 'iklim_haftasi',     label: 'İklim Haftası / Tematik Hafta',    color: '#009E73' }, // Okabe-Ito teal
  { value: 'program_etkinlik',  label: 'Program / Etkinlik',               color: '#56B4E9' }, // Okabe-Ito açık mavi
  { value: 'resmi_tatil',       label: 'Resmi Tatiller / Anma Günleri',    color: '#CC79A7' }, // Okabe-Ito pembe/mor
  { value: 'diger',             label: 'Diğer',                            color: '#999999' }, // nötr gri
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map(c => [c.value, c])
) as Record<EventCategory, typeof CATEGORIES[0]>;

export const STATUSES: Array<{ value: EventStatus; label: string; color: string }> = [
  { value: 'kesin',            label: 'Kesin',           color: '#fef08a' },
  { value: 'taslak',           label: 'Taslak',          color: '#fbcfe8' },
  { value: 'teyit_bekliyor',   label: 'Teyit Bekliyor',  color: '#fde68a' },
];

export const STATUS_MAP = Object.fromEntries(
  STATUSES.map(s => [s.value, s])
) as Record<EventStatus, typeof STATUSES[0]>;

export const PARTICIPATION_LEVELS = [
  'Bakan',
  'Bakan Yardımcısı',
  'Genel Müdür',
  'Diğer',
];

export const VIEW_PREFERENCES = [
  { value: 'both',         label: 'Her İkisi (Yıllık + Aylık)' },
  { value: 'yearly_only',  label: 'Yalnızca Yıllık' },
  { value: 'monthly_only', label: 'Yalnızca Aylık' },
];

export const PARTICIPANT_TYPES = [
  { value: 'kisi',         label: 'Kişi' },
  { value: 'kurum',        label: 'Kurum' },
  { value: 'ulke',         label: 'Ülke' },
  { value: 'organizasyon', label: 'Organizasyon' },
];
