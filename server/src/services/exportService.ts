import ExcelJS from 'exceljs';
import type { Event } from '../types';

const TR_MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

const TR_DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cts', 'Paz'];

const CATEGORY_COLORS: Record<string, string> = {
  konferans_forum:  '0072B2', // mavi
  zirve_kongre:     'D55E00', // vermilyon
  toplanti_diyalog: 'E69F00', // amber
  iklim_haftasi:    '009E73', // teal
  program_etkinlik: '56B4E9', // açık mavi
  resmi_tatil:      'CC79A7', // pembe/mor
  diger:            '999999', // gri
};

const STATUS_FILL: Record<string, string> = {
  kesin:            'fef08a', // açık sarı
  taslak:           'fbcfe8', // açık pembe
  teyit_bekliyor:   'fde68a', // açık amber
};

function getCellColor(event: Event): string {
  if (event.color) return event.color.replace('#', '');
  return CATEGORY_COLORS[event.category] ?? '999999';
}

function getContrastColor(hex: string): string {
  // Returns black or white ARGB depending on background luminance
  const r = parseInt(hex.slice(0, 2), 16) || 0;
  const g = parseInt(hex.slice(2, 4), 16) || 0;
  const b = parseInt(hex.slice(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? 'FF111111' : 'FFFFFFFF';
}

function applyHeaderStyle(cell: ExcelJS.Cell, text: string) {
  cell.value = text;
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2C3E50' } };
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  cell.border = {
    top: { style: 'thin' }, bottom: { style: 'thin' },
    left: { style: 'thin' }, right: { style: 'thin' }
  };
}

export async function buildListExcel(events: Event[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Takvim Takip';
  const ws = wb.addWorksheet('Etkinlikler');

  ws.columns = [
    { header: 'Başlık', key: 'title', width: 40 },
    { header: 'Başlangıç', key: 'start_date', width: 14 },
    { header: 'Bitiş', key: 'end_date', width: 14 },
    { header: 'Kategori', key: 'category', width: 18 },
    { header: 'Şehir', key: 'city', width: 16 },
    { header: 'Ülke', key: 'country', width: 16 },
    { header: 'Katılım Düzeyi', key: 'participation_level', width: 18 },
    { header: 'Durum', key: 'status', width: 18 },
    { header: 'Katılımcılar', key: 'participants', width: 30 },
    { header: 'Açıklama', key: 'description', width: 40 },
    { header: 'Görünüm', key: 'view_preference', width: 16 },
  ];

  const headerRow = ws.getRow(1);
  headerRow.eachCell(cell => {
    applyHeaderStyle(cell, String(cell.value ?? ''));
  });
  headerRow.height = 30;

  const CATEGORY_TR: Record<string, string> = {
    toplanti: 'Toplantı', ikili_gorusme: 'İkili Görüşme', zirve: 'Zirve',
    konferans: 'Konferans', forum: 'Forum', cop_toplantisi: 'COP Toplantısı',
    resmi_ziyaret: 'Resmi Ziyaret', iklim_haftasi: 'İklim Haftası', diger: 'Diğer'
  };
  const STATUS_TR: Record<string, string> = {
    kesin: 'Kesin', taslak: 'Taslak', teyit_bekliyor: 'Teyit Bekliyor'
  };
  const VIEW_TR: Record<string, string> = {
    both: 'Her İkisi', yearly_only: 'Yalnız Yıllık', monthly_only: 'Yalnız Aylık'
  };

  for (const ev of events) {
    const row = ws.addRow({
      title: ev.title,
      start_date: ev.start_date,
      end_date: ev.end_date,
      category: CATEGORY_TR[ev.category] ?? ev.category,
      city: ev.city ?? '',
      country: ev.country ?? '',
      participation_level: ev.participation_level ?? '',
      status: STATUS_TR[ev.status] ?? ev.status,
      participants: ev.participants.map(p => p.name).join(', '),
      description: ev.description ?? '',
      view_preference: VIEW_TR[ev.view_preference] ?? ev.view_preference,
    });

    const color = getCellColor(ev);
    row.getCell('title').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + color } };

    const statusColor = STATUS_FILL[ev.status] ?? 'FFFFFF';
    row.getCell('status').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + statusColor } };

    row.eachCell(cell => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFDDDDDD' } },
        bottom: { style: 'thin', color: { argb: 'FFDDDDDD' } },
        left: { style: 'thin', color: { argb: 'FFDDDDDD' } },
        right: { style: 'thin', color: { argb: 'FFDDDDDD' } },
      };
      cell.alignment = { vertical: 'top', wrapText: true };
    });
    row.height = 20;
  }

  ws.autoFilter = { from: 'A1', to: 'L1' };
  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];

  return wb.xlsx.writeBuffer() as unknown as Promise<Buffer>;
}

export async function buildMonthlyExcel(year: number, month: number, events: Event[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const monthName = TR_MONTHS[month - 1];
  const ws = wb.addWorksheet(`${monthName} ${year}`);

  // Calendar grid: 7 columns (Mon-Sun)
  const colWidth = 22;
  for (let i = 1; i <= 7; i++) {
    ws.getColumn(i).width = colWidth;
  }

  // Title row
  ws.mergeCells(1, 1, 1, 7);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `${monthName} ${year}`;
  titleCell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2C3E50' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 35;

  // Day headers row
  for (let d = 0; d < 7; d++) {
    const cell = ws.getCell(2, d + 1);
    applyHeaderStyle(cell, TR_DAYS_SHORT[d]);
  }
  ws.getRow(2).height = 25;

  // Build date grid
  const firstDay = new Date(year, month - 1, 1);
  // Monday = 0, so shift Sunday (0) to 6
  let startDow = firstDay.getDay() - 1;
  if (startDow < 0) startDow = 6;

  const daysInMonth = new Date(year, month, 0).getDate();

  // Group events by date
  const byDate: Record<string, Event[]> = {};
  for (const ev of events) {
    const d = ev.start_date;
    if (!byDate[d]) byDate[d] = [];
    byDate[d].push(ev);
    // Also add to range days
    if (ev.end_date !== ev.start_date) {
      let cur = new Date(ev.start_date);
      cur.setDate(cur.getDate() + 1);
      const end = new Date(ev.end_date);
      while (cur <= end) {
        const key = cur.toISOString().slice(0, 10);
        if (!byDate[key]) byDate[key] = [];
        if (!byDate[key].some(e => e.id === ev.id)) byDate[key].push(ev);
        cur.setDate(cur.getDate() + 1);
      }
    }
  }

  let currentRow = 3;
  let dayOfMonth = 1;
  let col = startDow;

  while (dayOfMonth <= daysInMonth) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}`;
    const dayEvents = byDate[dateStr] ?? [];
    const rowHeight = Math.max(30, dayEvents.length * 20 + 20);

    const cell = ws.getCell(currentRow, col + 1);
    let cellText = `${dayOfMonth}`;
    if (dayEvents.length > 0) {
      cellText += '\n' + dayEvents.map(e => `• ${e.title}${e.participation_level ? ` (${e.participation_level})` : ''}`).join('\n');
    }
    cell.value = cellText;
    cell.alignment = { vertical: 'top', wrapText: true };
    cell.border = {
      top: { style: 'medium' }, bottom: { style: 'thin' },
      left: { style: 'medium' }, right: { style: 'thin' }
    };

    if (dayEvents.length > 0) {
      const color = getCellColor(dayEvents[0]);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + color } };
    }
    cell.font = { bold: dayEvents.length > 0 };

    ws.getRow(currentRow).height = rowHeight;

    col++;
    dayOfMonth++;
    if (col === 7) {
      col = 0;
      currentRow++;
    }
  }

  return wb.xlsx.writeBuffer() as unknown as Promise<Buffer>;
}

export async function buildYearlyExcel(year: number, events: Event[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`${year} Yıllık Takvim`);

  // Gantt-style layout:
  // - 6 months per row, 2 rows = 12 months
  // - Each month: [day-num col] [day-abbr col] [event track cols...]
  // - Each event is a vertically merged cell spanning its date range
  // - Concurrent events in the same month get separate track columns
  const MONTHS_PER_ROW = 6;
  const MONTH_ROW_COUNT = 2;
  const DAY_NUM_WIDTH = 4;
  const DAY_ABBR_WIDTH = 5;
  const TRACK_WIDTH = 22;
  const GAP_COL_WIDTH = 1.5; // visual separator between months
  const ROW_HEIGHT = 15;
  const HEADER_HEIGHT = 22;
  const GROUP_GAP_ROWS = 3;
  const MAX_DAYS = 31;

  const pad = (n: number) => String(n).padStart(2, '0');

  function monthBounds(month: number) {
    const first = `${year}-${pad(month)}-01`;
    const last  = `${year}-${pad(month)}-${pad(new Date(year, month, 0).getDate())}`;
    return { first, last };
  }

  // Assign each event in a month to a "track" (column slot) using interval scheduling.
  // Events that don't overlap can share the same track.
  function assignTracks(month: number): { map: Map<number, number>; count: number } {
    const { first, last } = monthBounds(month);
    const mEvs = events.filter(ev => ev.start_date <= last && ev.end_date >= first);

    // Sort by effective start within month, then by event id for stability
    mEvs.sort((a, b) => {
      const sa = a.start_date < first ? first : a.start_date;
      const sb = b.start_date < first ? first : b.start_date;
      return sa.localeCompare(sb) || a.id - b.id;
    });

    const tMap = new Map<number, number>(); // event.id → track index
    const trackEnds: string[] = [];         // track index → latest end date used

    for (const ev of mEvs) {
      const effStart = ev.start_date < first ? first : ev.start_date;
      const effEnd   = ev.end_date   > last  ? last  : ev.end_date;
      // Find earliest free track
      let t = trackEnds.findIndex(end => end < effStart);
      if (t === -1) { t = trackEnds.length; trackEnds.push(''); }
      tMap.set(ev.id, t);
      trackEnds[t] = effEnd;
    }

    return { map: tMap, count: Math.max(1, trackEnds.length) };
  }

  // Pre-compute tracks for all 12 months
  const trackData = Array.from({ length: 12 }, (_, i) => assignTracks(i + 1));

  // Each of the 6 column positions (mCol 0-5) may host months from both row groups.
  // Use the maximum track count across both groups so columns align vertically.
  const posTrackCounts = Array.from({ length: MONTHS_PER_ROW }, (_, mCol) =>
    Math.max(...Array.from({ length: MONTH_ROW_COUNT }, (__, mRow) =>
      trackData[mRow * MONTHS_PER_ROW + mCol].count
    ))
  );

  // Calculate base Excel column for each of the 6 month positions
  const posBaseCol: number[] = [];
  let colCursor = 1;
  for (let mCol = 0; mCol < MONTHS_PER_ROW; mCol++) {
    posBaseCol.push(colCursor);
    colCursor += 2 + posTrackCounts[mCol]; // day-num + day-abbr + tracks
    if (mCol < MONTHS_PER_ROW - 1) colCursor += 1; // gap column
  }

  // Set column widths
  for (let mCol = 0; mCol < MONTHS_PER_ROW; mCol++) {
    const base = posBaseCol[mCol];
    ws.getColumn(base).width = DAY_NUM_WIDTH;
    ws.getColumn(base + 1).width = DAY_ABBR_WIDTH;
    for (let t = 0; t < posTrackCounts[mCol]; t++) {
      ws.getColumn(base + 2 + t).width = TRACK_WIDTH;
    }
    if (mCol < MONTHS_PER_ROW - 1) {
      ws.getColumn(base + 2 + posTrackCounts[mCol]).width = GAP_COL_WIDTH;
    }
  }

  // Calculate start row for each of the 2 row groups
  const groupStartRows: number[] = [];
  { let r = 1;
    for (let mRow = 0; mRow < MONTH_ROW_COUNT; mRow++) {
      groupStartRows.push(r);
      r += 1 + MAX_DAYS + GROUP_GAP_ROWS; // header + days + gap
    }
  }

  // Border helpers
  const thin   = { style: 'thin'   as const, color: { argb: 'FFDDDDDD' } };
  const medium = { style: 'medium' as const, color: { argb: 'FFFFFFFF' } };
  const thinB  = { top: thin,   bottom: thin,   left: thin,   right: thin   };
  const medB   = { top: medium, bottom: medium, left: medium, right: medium };

  const wkFill = { type: 'pattern' as const, pattern: 'solid' as const,
                   fgColor: { argb: 'FFF0F0F0' } };

  // ── Render ──────────────────────────────────────────────────────────────────
  for (let mRow = 0; mRow < MONTH_ROW_COUNT; mRow++) {
    const startRow = groupStartRows[mRow];

    // Pre-calculate dynamic row heights for this group.
    // For each event, estimate how many text lines it needs, then spread
    // that required pixel height evenly across the days it spans.
    // Each day row gets the maximum height required by any event touching it.
    const CHARS_PER_LINE = 26; // approx chars fitting per line at 8 pt in a TRACK_WIDTH=22 column
    const LINE_H_PX      = 13; // px per text line at 8 pt
    const CELL_PAD_PX    = 8;  // vertical padding inside event cell

    const rowHeights = new Array(MAX_DAYS + 1).fill(ROW_HEIGHT); // index 1..31

    for (let mc = 0; mc < MONTHS_PER_ROW; mc++) {
      const mi = mRow * MONTHS_PER_ROW + mc;
      const mo = mi + 1;
      const { first: fl, last: ll } = monthBounds(mo);
      const mev = events.filter(ev => ev.start_date <= ll && ev.end_date >= fl);

      for (const ev of mev) {
        const effS = ev.start_date < fl ? fl : ev.start_date;
        const effE = ev.end_date   > ll ? ll : ev.end_date;
        const ds   = parseInt(effS.slice(8, 10));
        const de   = parseInt(effE.slice(8, 10));
        const span = de - ds + 1;

        // Build event text to estimate line count
        let txt = ev.title;
        const loc = [ev.city, ev.country].filter(Boolean).join(', ');
        if (loc) txt += `\n(${loc})`;

        const linesNeeded = txt.split('\n').reduce(
          (sum, ln) => sum + Math.max(1, Math.ceil(ln.length / CHARS_PER_LINE)), 0
        );
        const totalPx  = linesNeeded * LINE_H_PX + CELL_PAD_PX;
        const perRowPx = Math.ceil(totalPx / span);

        for (let d = ds; d <= de && d <= MAX_DAYS; d++) {
          rowHeights[d] = Math.max(rowHeights[d], perRowPx);
        }
      }
    }

    ws.getRow(startRow).height = HEADER_HEIGHT;
    for (let d = 1; d <= MAX_DAYS; d++) ws.getRow(startRow + d).height = rowHeights[d];

    for (let mCol = 0; mCol < MONTHS_PER_ROW; mCol++) {
      const monthIdx  = mRow * MONTHS_PER_ROW + mCol;
      const month     = monthIdx + 1;
      const base      = posBaseCol[mCol];
      const numTracks = posTrackCounts[mCol];
      const { map: tMap } = trackData[monthIdx];
      const { first: firstDay, last: lastDay } = monthBounds(month);
      const daysInMonth = new Date(year, month, 0).getDate();

      // Filter events for this month
      const mEvs = events.filter(ev => ev.start_date <= lastDay && ev.end_date >= firstDay);

      // Track which (row, col) cells are covered by a merged event block
      const covered = new Set<string>();

      // ── Month header (merged across all columns for this month) ──
      const lastMonthCol = base + 1 + numTracks;
      ws.mergeCells(startRow, base, startRow, lastMonthCol);
      const hCell = ws.getCell(startRow, base);
      hCell.value = `${TR_MONTHS[monthIdx]} ${year}`;
      hCell.font      = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
      hCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2C3E50' } };
      hCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // ── Event blocks (merged cells spanning each event's date range) ──
      for (const ev of mEvs) {
        const effStart = ev.start_date < firstDay ? firstDay : ev.start_date;
        const effEnd   = ev.end_date   > lastDay  ? lastDay  : ev.end_date;
        const t        = tMap.get(ev.id) ?? 0;
        const tCol     = base + 2 + t;
        const r1       = startRow + parseInt(effStart.slice(8, 10));
        const r2       = startRow + parseInt(effEnd.slice(8, 10));

        // Mark all cells in this block as covered
        for (let r = r1; r <= r2; r++) covered.add(`${r},${tCol}`);

        // Merge rows if multi-day
        if (r2 > r1) ws.mergeCells(r1, tCol, r2, tCol);

        const bgHex  = getCellColor(ev);
        const fgArgb = getContrastColor(bgHex);

        let txt = ev.title;
        const loc = [ev.city, ev.country].filter(Boolean).join(', ');
        if (loc) txt += `\n(${loc})`;

        const evCell = ws.getCell(r1, tCol);
        evCell.value     = txt;
        evCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + bgHex } };
        evCell.font      = { bold: true, size: 8, color: { argb: fgArgb } };
        evCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        evCell.border    = medB;
      }

      // ── Day number & abbreviation cells ──
      for (let d = 1; d <= daysInMonth; d++) {
        const dataRow = startRow + d;
        const dow     = new Date(year, month - 1, d).getDay();
        const dowIdx  = dow === 0 ? 6 : dow - 1;
        const isWknd  = dow === 0 || dow === 6;
        const dayClr  = isWknd ? 'FFAAAAAA' : 'FF333333';

        const dnCell = ws.getCell(dataRow, base);
        dnCell.value     = d;
        dnCell.alignment = { horizontal: 'center', vertical: 'middle' };
        dnCell.border    = thinB;
        dnCell.font      = { size: 9, color: { argb: dayClr } };
        if (isWknd) dnCell.fill = wkFill;

        const daCell = ws.getCell(dataRow, base + 1);
        daCell.value     = TR_DAYS_SHORT[dowIdx];
        daCell.alignment = { horizontal: 'center', vertical: 'middle' };
        daCell.border    = thinB;
        daCell.font      = { size: 9, color: { argb: dayClr } };
        if (isWknd) daCell.fill = wkFill;

        // Empty track cells (not part of any event block)
        for (let t = 0; t < numTracks; t++) {
          const tCol = base + 2 + t;
          if (!covered.has(`${dataRow},${tCol}`)) {
            const tc = ws.getCell(dataRow, tCol);
            tc.border = thinB;
            if (isWknd) tc.fill = wkFill;
          }
        }
      }
    }
  }

  return wb.xlsx.writeBuffer() as unknown as Promise<Buffer>;
}
