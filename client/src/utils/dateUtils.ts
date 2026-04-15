export const TR_MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

export const TR_MONTHS_SHORT = [
  'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz',
  'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara',
];

export const TR_DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cts', 'Paz'];
export const TR_DAYS_LONG  = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

/** Returns Mon-indexed day of week (0=Mon, 6=Sun) */
export function getDayOfWeekMon(date: Date): number {
  const d = date.getDay(); // 0=Sun
  return d === 0 ? 6 : d - 1;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** YYYY-MM-DD string from year/month/day */
export function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Parse YYYY-MM-DD to { year, month, day } */
export function parseDateStr(s: string): { year: number; month: number; day: number } {
  const [y, m, d] = s.split('-').map(Number);
  return { year: y, month: m, day: d };
}

/** Format YYYY-MM-DD to Turkish display e.g. "15 Mart 2026" */
export function formatTurkish(dateStr: string): string {
  const { year, month, day } = parseDateStr(dateStr);
  return `${day} ${TR_MONTHS[month - 1]} ${year}`;
}

/** Format YYYY-MM-DD to day abbreviation */
export function getDayAbbr(dateStr: string): string {
  const { year, month, day } = parseDateStr(dateStr);
  const d = new Date(year, month - 1, day).getDay();
  const monIdx = d === 0 ? 6 : d - 1;
  return TR_DAYS_SHORT[monIdx];
}

/** Returns all calendar cells (including leading/trailing nulls) for a month */
export function getMonthGrid(year: number, month: number): Array<number | null> {
  const firstDow = getDayOfWeekMon(new Date(year, month - 1, 1));
  const total = daysInMonth(year, month);
  const cells: Array<number | null> = Array(firstDow).fill(null);
  for (let d = 1; d <= total; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** Today's date string YYYY-MM-DD (local time, no UTC shift) */
export function todayStr(): string {
  const d = new Date();
  return toDateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/**
 * Returns the next day as a YYYY-MM-DD string.
 * Uses local-time arithmetic — avoids UTC-shift bugs from toISOString().
 */
export function nextDayStr(dateStr: string): string {
  const { year, month, day } = parseDateStr(dateStr);
  const d = new Date(year, month - 1, day); // local midnight
  d.setDate(d.getDate() + 1);
  return toDateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** Returns the Monday of the week containing the given date (YYYY-MM-DD) */
export function getWeekStartMonday(dateStr: string): string {
  const { year, month, day } = parseDateStr(dateStr);
  const d = new Date(year, month - 1, day);
  const dow = getDayOfWeekMon(d); // 0=Mon
  d.setDate(d.getDate() - dow);
  return toDateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** Returns 7 YYYY-MM-DD strings starting from the given Monday */
export function getWeekDays(mondayStr: string): string[] {
  const days: string[] = [];
  let cur = mondayStr;
  for (let i = 0; i < 7; i++) {
    days.push(cur);
    if (i < 6) cur = nextDayStr(cur);
  }
  return days;
}

/**
 * Iterate from startDate to endDate (inclusive), calling fn for each YYYY-MM-DD.
 * Timezone-safe: compares strings lexicographically, advances with local-time arithmetic.
 */
export function forEachDayInRange(startDate: string, endDate: string, fn: (dateStr: string) => void): void {
  let cur = startDate;
  while (cur <= endDate) {
    fn(cur);
    cur = nextDayStr(cur);
  }
}
