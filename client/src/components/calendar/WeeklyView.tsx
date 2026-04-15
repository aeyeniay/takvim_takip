import { useState } from 'react';
import { useUIStore } from '@/store/uiStore';
import { useCanEdit } from '@/store/authStore';
import { downloadExcel } from '@/api/events';
import { useMeetings, useDeleteMeeting } from '@/api/meetings';
import { TR_DAYS_LONG, TR_DAYS_SHORT, getWeekDays, todayStr, parseDateStr, TR_MONTHS } from '@/utils/dateUtils';
import type { Meeting } from '@/types/meeting';
import MeetingModal from '@/components/meeting/MeetingModal';
import clsx from 'clsx';

export default function WeeklyView() {
  const { weekStartDate } = useUIStore();
  const canEdit = useCanEdit();
  const weekDays = getWeekDays(weekStartDate);
  const weekEnd = weekDays[6];

  const { data: meetings = [], isLoading } = useMeetings({
    start: weekDays[0],
    end: weekEnd,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState('');
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const deleteMutation = useDeleteMeeting();

  const today = todayStr();

  // Group by date
  const byDate: Record<string, Meeting[]> = {};
  for (const m of meetings) {
    if (!byDate[m.date]) byDate[m.date] = [];
    byDate[m.date].push(m);
  }

  function getTimeless(dateStr: string): Meeting[] {
    return (byDate[dateStr] ?? []).filter(m => !m.time);
  }

  function getTimedBySlot(dateStr: string): Record<string, Meeting[]> {
    const timed = (byDate[dateStr] ?? []).filter(m => m.time);
    const slotMap: Record<string, Meeting[]> = {};
    for (const m of timed) {
      const slot = m.time!;
      if (!slotMap[slot]) slotMap[slot] = [];
      slotMap[slot].push(m);
    }
    return slotMap;
  }

  // Unique sorted time slots
  const allTimedSlots = new Set<string>();
  for (const dateStr of weekDays) {
    for (const m of (byDate[dateStr] ?? []).filter(m => m.time)) {
      allTimedSlots.add(m.time!);
    }
  }
  const sortedSlots = Array.from(allTimedSlots).sort();
  const hasTimeless = weekDays.some(d => getTimeless(d).length > 0);

  function openNewMeeting(date?: string) {
    setEditingMeeting(null);
    setModalDate(date ?? '');
    setModalOpen(true);
  }

  function openEditMeeting(meeting: Meeting) {
    setEditingMeeting(meeting);
    setModalDate('');
    setModalOpen(true);
  }

  async function handleDelete(id: number) {
    if (!window.confirm('Bu programı silmek istediğinize emin misiniz?')) return;
    await deleteMutation.mutateAsync(id);
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Yükleniyor...</div>;
  }

  return (
    <>
      <div className="flex flex-col h-full">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-3 shrink-0">
          <h2 className="text-lg sm:text-xl font-bold text-gray-800">Haftalık Program</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => downloadExcel('weekly', { start: weekDays[0], end: weekEnd })}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-lg text-sm sm:text-base font-semibold transition-colors"
            >
              <span>⬇</span>
              <span className="hidden sm:inline">Excel İndir</span>
            </button>
            {canEdit && (
            <button
              onClick={() => openNewMeeting()}
              className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white px-3 py-2 rounded-lg text-sm sm:text-base font-medium transition-colors"
            >
              <span className="text-lg leading-none">+</span>
              Program Ekle
            </button>
            )}
          </div>
        </div>

        {/* ===== DESKTOP: Grid table (md+) ===== */}
        <div className="hidden md:block bg-white rounded-xl border border-gray-300 shadow-sm overflow-auto flex-1">
          <table className="w-full border-collapse table-fixed">
            <colgroup>
              <col className="w-[80px]" />
              <col /><col /><col /><col /><col /><col /><col />
            </colgroup>
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="bg-gray-100 border-b-2 border-r border-gray-300 px-2 py-3 text-sm font-medium text-gray-400">Saat</th>
                {weekDays.map((dateStr, i) => {
                  const p = parseDateStr(dateStr);
                  const isToday = dateStr === today;
                  const isWeekend = i >= 5;
                  return (
                    <th key={dateStr} className={clsx('border-b-2 border-r border-gray-300 last:border-r-0 px-1 py-3 text-center', isToday ? 'bg-brand-50' : 'bg-gray-100')}>
                      <div className={clsx('text-sm font-medium uppercase tracking-wide', isToday ? 'text-brand-700' : isWeekend ? 'text-gray-400' : 'text-gray-500')}>{TR_DAYS_LONG[i]}</div>
                      <div className={clsx('text-xl font-bold mt-0.5 w-10 h-10 flex items-center justify-center rounded-full mx-auto', isToday && 'bg-brand-600 text-white', !isToday && isWeekend && 'text-gray-400', !isToday && !isWeekend && 'text-gray-800')}>{p.day}</div>
                      <div className={clsx('text-xs mt-0.5', isToday ? 'text-brand-600 font-medium' : 'text-gray-400')}>{TR_MONTHS[p.month - 1]}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {hasTimeless && (
                <tr>
                  <td className="border-b border-r border-gray-300 bg-amber-50 px-1 py-2 text-sm text-amber-700 font-semibold text-center align-top whitespace-nowrap">Saati<br/>belli değil</td>
                  {weekDays.map((dateStr, i) => (
                    <td key={dateStr} className={clsx('border-b border-r border-gray-300 last:border-r-0 px-1.5 py-1.5 align-top', dateStr === today ? 'bg-brand-50/30' : i >= 5 ? 'bg-gray-50/50' : '')}>
                      {getTimeless(dateStr).map(m => <MeetingChip key={m.id} meeting={m} onEdit={canEdit ? () => openEditMeeting(m) : undefined} onDelete={canEdit ? () => handleDelete(m.id) : undefined} />)}
                    </td>
                  ))}
                </tr>
              )}
              {sortedSlots.map(slot => (
                <tr key={slot}>
                  <td className="border-b border-r border-gray-300 bg-gray-50 px-1 py-2 text-sm font-mono font-semibold text-gray-500 text-center align-top whitespace-nowrap">{slot}</td>
                  {weekDays.map((dateStr, i) => {
                    const slotMeetings = getTimedBySlot(dateStr)[slot] ?? [];
                    return (
                      <td key={dateStr} className={clsx('border-b border-r border-gray-300 last:border-r-0 px-1.5 py-1.5 align-top', dateStr === today ? 'bg-brand-50/30' : i >= 5 ? 'bg-gray-50/50' : '')}>
                        {slotMeetings.map(m => <MeetingChip key={m.id} meeting={m} onEdit={canEdit ? () => openEditMeeting(m) : undefined} onDelete={canEdit ? () => handleDelete(m.id) : undefined} />)}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {sortedSlots.length === 0 && !hasTimeless && (
                <tr><td colSpan={8} className="text-center py-12 text-gray-300 text-base">Bu hafta henüz program yok</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ===== MOBILE: Vertical day cards (< md) ===== */}
        <div className="md:hidden space-y-3 flex-1">
          {weekDays.map((dateStr, i) => {
            const p = parseDateStr(dateStr);
            const isToday = dateStr === today;
            const dayMeetings = byDate[dateStr] ?? [];
            const timeless = dayMeetings.filter(m => !m.time);
            const timed = dayMeetings.filter(m => m.time).sort((a, b) => (a.time! < b.time! ? -1 : 1));

            return (
              <div
                key={dateStr}
                className={clsx(
                  'bg-white rounded-xl border shadow-sm overflow-hidden',
                  isToday ? 'border-brand-300 ring-1 ring-brand-200' : 'border-gray-200',
                )}
              >
                {/* Day header */}
                <div className={clsx('flex items-center justify-between px-3 py-2.5 border-b', isToday ? 'bg-brand-50 border-brand-100' : 'bg-gray-50 border-gray-100')}>
                  <div className="flex items-center gap-2.5">
                    <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center font-bold text-base', isToday ? 'bg-brand-600 text-white' : 'bg-white text-gray-700 border border-gray-200')}>
                      {p.day}
                    </div>
                    <div>
                      <div className={clsx('font-semibold text-base', isToday ? 'text-brand-700' : 'text-gray-800')}>
                        {TR_DAYS_LONG[i]}
                      </div>
                      <div className={clsx('text-sm', isToday ? 'text-brand-500' : 'text-gray-400')}>
                        {p.day} {TR_MONTHS[p.month - 1]} {p.year}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => openNewMeeting(dateStr)}
                    className="text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-md p-1.5 transition-colors"
                    title="Bu güne program ekle"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </button>
                </div>

                {/* Meetings list */}
                <div>
                  {dayMeetings.length === 0 ? (
                    <div className="px-4 py-4 text-base text-gray-300 italic text-center">Program yok</div>
                  ) : (
                    <>
                      {/* Timeless */}
                      {timeless.map(m => (
                        <MobileMeetingRow key={m.id} meeting={m} onEdit={canEdit ? () => openEditMeeting(m) : undefined} onDelete={canEdit ? () => handleDelete(m.id) : undefined} />
                      ))}
                      {/* Timed */}
                      {timed.map(m => (
                        <MobileMeetingRow key={m.id} meeting={m} onEdit={canEdit ? () => openEditMeeting(m) : undefined} onDelete={canEdit ? () => handleDelete(m.id) : undefined} />
                      ))}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <MeetingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultDate={modalDate}
        editing={editingMeeting}
      />
    </>
  );
}

/* ── Desktop: compact chip for table cells ── */
function MeetingChip({ meeting, onEdit, onDelete }: { meeting: Meeting; onEdit?: () => void; onDelete?: () => void }) {
  const [hover, setHover] = useState(false);
  const hasActions = onEdit || onDelete;

  return (
    <div
      className="group relative bg-brand-50 border border-brand-200 rounded-md px-2 py-1.5 mb-1.5 cursor-default text-sm leading-snug hover:bg-brand-100 transition-colors"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className={`font-medium text-gray-800 break-words ${hasActions ? 'pr-8' : ''}`}>{meeting.title}</div>
      {meeting.note && (
        <span className="inline-block mt-0.5 text-xs text-brand-600 bg-brand-100 rounded px-1.5 py-0.5 font-medium">{meeting.note}</span>
      )}
      {hover && hasActions && (
        <div className="absolute top-1 right-1 flex gap-0.5 bg-white rounded shadow-sm border border-gray-200 p-0.5">
          {onEdit && <button onClick={onEdit} className="p-1 text-gray-400 hover:text-brand-600 rounded transition-colors" title="Düzenle">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
          </button>}
          {onDelete && <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-600 rounded transition-colors" title="Sil">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
          </button>}
        </div>
      )}
    </div>
  );
}

/* ── Mobile: full-width meeting row ── */
function MobileMeetingRow({ meeting, onEdit, onDelete }: { meeting: Meeting; onEdit?: () => void; onDelete?: () => void }) {
  const hasActions = onEdit || onDelete;
  return (
    <div className="flex items-start gap-3 px-3 py-3 border-b border-gray-100 last:border-b-0 active:bg-gray-50">
      {/* Time */}
      <div className="shrink-0 w-14 text-right pt-0.5">
        {meeting.time ? (
          <span className="font-mono font-bold text-base text-brand-700">{meeting.time}</span>
        ) : (
          <span className="text-xs text-amber-500 font-medium leading-tight block">Saati<br/>belli değil</span>
        )}
      </div>

      {/* Dot + line */}
      <div className="shrink-0 flex flex-col items-center pt-2">
        <div className="w-2.5 h-2.5 rounded-full bg-brand-400" />
        <div className="w-px flex-1 bg-gray-200 mt-1" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="text-base font-medium text-gray-800 break-words">{meeting.title}</div>
        {meeting.note && (
          <span className="inline-block mt-1 text-sm text-brand-600 bg-brand-50 rounded px-2 py-0.5 font-medium">{meeting.note}</span>
        )}
      </div>

      {/* Actions */}
      {hasActions && (
      <div className="shrink-0 flex flex-col gap-1 pt-0.5">
        {onEdit && <button onClick={onEdit} className="p-1.5 text-gray-300 hover:text-brand-600 rounded transition-colors" title="Düzenle">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
        </button>}
        {onDelete && <button onClick={onDelete} className="p-1.5 text-gray-300 hover:text-red-600 rounded transition-colors" title="Sil">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
        </button>}
      </div>
      )}
    </div>
  );
}
