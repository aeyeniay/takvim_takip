import { CATEGORY_MAP, STATUS_MAP } from '@/constants/categories';
import type { Event } from '@/types/event';

export function getEventColor(event: Event): string {
  if (event.color) return event.color;
  return CATEGORY_MAP[event.category]?.color ?? '#94a3b8';
}

export function getStatusColor(status: string): string {
  return STATUS_MAP[status as keyof typeof STATUS_MAP]?.color ?? '#e5e7eb';
}

/** Lighten a hex color (e.g. for backgrounds) */
export function hexWithOpacity(hex: string, opacity: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${opacity})`;
}

/** Determine if text should be black or white on a given bg color */
export function contrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#111827' : '#ffffff';
}
