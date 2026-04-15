import { useUIStore } from '@/store/uiStore';
import { useEvents } from '@/api/events';
import { TR_MONTHS, TR_DAYS_SHORT, getMonthGrid, toDateStr, todayStr, forEachDayInRange } from '@/utils/dateUtils';
import EventChip from './EventChip';
import { getEventColor, contrastColor } from '@/utils/colorUtils';
import type { Event } from '@/types/event';
import clsx from 'clsx';

export default function MonthlyView() {
  const { year, month, filters, selectEvent, selectedEventId } = useUIStore();
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;

  const { data: events = [], isLoading } = useEvents({
    ...filters,
    month: monthStr,
    view: 'monthly_only',
  });

  // Group by date — timezone-safe string iteration
  const byDate: Record<string, Event[]> = {};
  for (const ev of events) {
    forEachDayInRange(ev.start_date, ev.end_date, (dateStr) => {
      if (!byDate[dateStr]) byDate[dateStr] = [];
      if (!byDate[dateStr].some(e => e.id === ev.id)) byDate[dateStr].push(ev);
    });
  }

  const cells = getMonthGrid(year, month);
  const today = todayStr();

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Yükleniyor...</div>;
  }

  return (
    <div className="bg-white rounded-xl border border-gray-300 shadow-sm overflow-hidden">
      {/* Month title */}
      <div className="px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-300 flex items-center gap-2">
        <h2 className="text-base sm:text-lg font-bold text-gray-800">
          {TR_MONTHS[month - 1]} {year}
        </h2>
        <span className="text-xs sm:text-sm text-gray-400">{events.length} etkinlik</span>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 border-b-2 border-gray-300">
        {TR_DAYS_SHORT.map((d, i) => (
          <div
            key={d}
            className={clsx(
              'text-center font-semibold',
              'text-[11px] py-1 sm:text-sm sm:py-2',
              i >= 5 ? 'text-gray-400' : 'text-gray-600'
            )}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7">
        {cells.map((day, idx) => {
          if (!day) {
            return (
              <div key={`empty-${idx}`} className="bg-gray-50 border-r border-b border-gray-300 sm:min-h-[90px]" />
            );
          }

          const dateStr = toDateStr(year, month, day);
          const dayEvents = byDate[dateStr] ?? [];
          const isToday = dateStr === today;
          const colIdx = idx % 7;
          const isWeekend = colIdx >= 5;

          return (
            <div
              key={day}
              className={clsx(
                'border-r border-b min-w-0 overflow-hidden',
                'p-0.5 sm:p-1.5 sm:min-h-[90px]',
                isToday ? 'bg-brand-50 border-brand-200' : 'border-gray-300',
                !isToday && isWeekend && 'bg-gray-50',
              )}
            >
              {/* Day number — mobile: yıllık stil, desktop: normal */}
              <div className={clsx(
                'font-semibold flex items-center justify-center rounded-full shrink-0',
                'text-[12px] w-5 h-5 mx-auto leading-none mb-0.5 sm:text-base sm:w-8 sm:h-8 sm:mb-1 sm:mx-0',
                isToday && 'bg-brand-600 text-white ring-2 ring-brand-300 ring-offset-1',
                !isToday && isWeekend && 'text-gray-400',
                !isToday && !isWeekend && 'text-gray-600 sm:text-gray-700',
              )}>
                {day}
              </div>

              {/* Events — mobile: yıllık takvim stili (inline), desktop: EventChip */}
              <div className="hidden sm:block">
                {dayEvents.map(ev => (
                  <EventChip key={ev.id} event={ev} />
                ))}
              </div>
              <div className="sm:hidden">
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
                      <div className="font-semibold break-words">{ev.title}</div>
                      {ev.participation_level && (
                        <div className="opacity-90 break-words">Katılım: {ev.participation_level}</div>
                      )}
                      {locationParts.length > 0 && (
                        <div className="opacity-80 break-words">Yer: {locationParts.join(', ')}</div>
                      )}
                      {ev.participants.length > 0 && (
                        <div className="opacity-75 break-words">
                          {ev.participants.map(p => p.name).join(', ')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
