import { useUIStore } from '@/store/uiStore';
import { useEvents } from '@/api/events';
import { TR_MONTHS, TR_DAYS_SHORT, getMonthGrid, toDateStr, todayStr, forEachDayInRange } from '@/utils/dateUtils';
import { CATEGORIES } from '@/constants/categories';
import { getEventColor, contrastColor } from '@/utils/colorUtils';
import type { Event } from '@/types/event';
import clsx from 'clsx';

export default function YearlyView() {
  const { year, filters, setYearMonth, setView, selectEvent, selectedEventId } = useUIStore();
  const { data: events = [], isLoading } = useEvents({
    ...filters,
    year: String(year),
    view: 'yearly_only',
  });

  // Group events by date — timezone-safe string iteration
  const byDate: Record<string, Event[]> = {};
  for (const ev of events) {
    forEachDayInRange(ev.start_date, ev.end_date, (dateStr) => {
      if (!byDate[dateStr]) byDate[dateStr] = [];
      if (!byDate[dateStr].some(e => e.id === ev.id)) byDate[dateStr].push(ev);
    });
  }

  const today = todayStr();

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Yükleniyor...</div>;
  }

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-4">
        {TR_MONTHS.map((monthName, mIdx) => {
          const month = mIdx + 1;
          const cells = getMonthGrid(year, month);

          return (
            <div key={monthName} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
              {/* Month header */}
              <button
                onClick={() => { setYearMonth(year, month); setView('monthly'); }}
                className="w-full px-3 py-2 bg-gray-800 hover:bg-gray-700 text-white text-base font-bold text-center transition-colors"
              >
                {monthName}
              </button>

              {/* Day headers */}
              <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-100">
                {TR_DAYS_SHORT.map(d => (
                  <div key={d} className="text-center text-[11px] font-semibold text-gray-400 py-1">{d}</div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7">
                {cells.map((day, cellIdx) => {
                  if (!day) {
                    return <div key={`empty-${cellIdx}`} className="border-t border-gray-50 min-h-[24px]" />;
                  }

                  const dateStr = toDateStr(year, month, day);
                  const dayEvents = byDate[dateStr] ?? [];
                  const isToday = dateStr === today;
                  const colIdx = cellIdx % 7;
                  const isWeekend = colIdx >= 5;

                  return (
                    <div
                      key={day}
                      className={clsx(
                        'border-t p-0.5 min-w-0 overflow-hidden',
                        isToday ? 'bg-brand-50 border-brand-200' : 'border-gray-100',
                        !isToday && isWeekend && 'bg-gray-50',
                      )}
                    >
                      {/* Day number */}
                      <div className={clsx(
                        'text-[12px] font-semibold leading-none mb-0.5 text-center w-5 h-5 mx-auto flex items-center justify-center rounded-full',
                        isToday && 'bg-brand-600 text-white ring-2 ring-brand-300 ring-offset-1',
                        !isToday && isWeekend && 'text-gray-400',
                        !isToday && !isWeekend && 'text-gray-600',
                      )}>
                        {day}
                      </div>

                      {/* Event cards — full info */}
                      {dayEvents.map(ev => {
                        const bg = getEventColor(ev);
                        const fg = contrastColor(bg);
                        const isSelected = selectedEventId === ev.id;
                        const locationParts = [ev.city, ev.country].filter(Boolean);
                        return (
                          <div
                            key={ev.id}
                            onClick={() => selectEvent(ev.id === selectedEventId ? null : ev.id)}
                            style={{ backgroundColor: bg, color: fg }}
                            className={clsx(
                              'rounded text-[11px] px-1 py-0.5 mb-0.5 cursor-pointer leading-tight w-full overflow-hidden break-words',
                              isSelected && 'ring-1 ring-offset-0 ring-gray-700'
                            )}
                          >
                            {/* 1. Etkinlik adı */}
                            <div className="font-semibold break-words">{ev.title}</div>
                            {/* 2. Katılım düzeyi */}
                            {ev.participation_level && (
                              <div className="opacity-90 break-words">Katılım: {ev.participation_level}</div>
                            )}
                            {/* 3. Yer */}
                            {locationParts.length > 0 && (
                              <div className="opacity-80 break-words">Yer: {locationParts.join(', ')}</div>
                            )}
                            {/* 4. Katılımcılar */}
                            {ev.participants.length > 0 && (
                              <div className="opacity-75 break-words">
                                {ev.participants.map(p => p.name).join(', ')}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 px-1">
        {CATEGORIES.map(cat => (
          <div key={cat.value} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: cat.color }} />
            <span className="text-xs text-gray-600">{cat.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
