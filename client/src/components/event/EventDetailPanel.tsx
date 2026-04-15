import { useEvent, useDeleteEvent } from '@/api/events';
import { useUIStore } from '@/store/uiStore';
import { useCanEdit } from '@/store/authStore';
import { CATEGORY_MAP, STATUS_MAP } from '@/constants/categories';
import { formatTurkish, getDayAbbr } from '@/utils/dateUtils';
import { getEventColor, contrastColor } from '@/utils/colorUtils';

interface Props { eventId: number; }

export default function EventDetailPanel({ eventId }: Props) {
  const { data: event, isLoading } = useEvent(eventId);
  const { selectEvent, openEditEventModal } = useUIStore();
  const deleteEvent = useDeleteEvent();
  const canEdit = useCanEdit();

  if (isLoading) {
    return (
      <aside className="w-full md:w-80 h-full bg-white md:bg-slate-100 md:border-l border-slate-300 flex items-center justify-center">
        <span className="text-gray-400 text-sm">Yükleniyor...</span>
      </aside>
    );
  }
  if (!event) return null;

  const bg = getEventColor(event);
  const fg = contrastColor(bg);
  const catInfo = CATEGORY_MAP[event.category];
  const statusInfo = STATUS_MAP[event.status];

  const isSingleDay = event.start_date === event.end_date;
  const dateDisplay = isSingleDay
    ? `${formatTurkish(event.start_date)} ${getDayAbbr(event.start_date)}`
    : `${formatTurkish(event.start_date)} – ${formatTurkish(event.end_date)}`;

  async function handleDelete() {
    if (!confirm('Bu etkinliği silmek istediğinizden emin misiniz?')) return;
    await deleteEvent.mutateAsync(event!.id);
    selectEvent(null);
  }

  return (
    <aside className="w-full md:w-80 md:border-l border-slate-300 bg-white md:bg-slate-100 flex flex-col overflow-y-auto shrink-0 md:h-full">
      {/* Mobile drag handle */}
      <div className="md:hidden flex justify-center pt-2 pb-1">
        <div className="w-10 h-1 rounded-full bg-gray-300" />
      </div>

      {/* Header */}
      <div className="px-5 md:px-4 py-4 rounded-t-none" style={{ backgroundColor: bg, color: fg }}>
        <div className="flex justify-between items-start gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
            {catInfo?.label}
          </span>
          <button
            onClick={() => selectEvent(null)}
            className="w-7 h-7 flex items-center justify-center rounded-full opacity-70 hover:opacity-100 transition-opacity"
            style={{ backgroundColor: `${fg}20` }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 3l8 8M11 3l-8 8" />
            </svg>
          </button>
        </div>
        <h2 className="text-lg md:text-base font-bold mt-2 md:mt-1 leading-snug">{event.title}</h2>
        <div className="flex items-center gap-2 mt-2 md:mt-1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-70 shrink-0">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span className="text-sm md:text-xs opacity-80">{dateDisplay}</span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 px-5 md:px-4 py-4 space-y-4 md:space-y-3 text-sm">

        {/* Status */}
        <div className="flex gap-2 flex-wrap">
          <span
            className="px-3 py-1 md:px-2 md:py-0.5 rounded-full text-xs font-medium"
            style={{ backgroundColor: statusInfo?.color ?? '#e5e7eb' }}
          >
            {statusInfo?.label}
          </span>
        </div>

        {/* Location */}
        {(event.city || event.country) && (
          <div className="flex items-start gap-2.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400 shrink-0 mt-0.5">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
              <circle cx="12" cy="9" r="2.5" />
            </svg>
            <div>
              <span className="text-xs text-gray-400 block">Yer</span>
              <span className="text-gray-800">
                {[event.city, event.country].filter(Boolean).join(', ')}
              </span>
            </div>
          </div>
        )}

        {/* Participation level */}
        {event.participation_level && (
          <div className="flex items-start gap-2.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400 shrink-0 mt-0.5">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" />
            </svg>
            <div>
              <span className="text-xs text-gray-400 block">Katılım Düzeyi</span>
              <span className="font-semibold text-gray-800">{event.participation_level}</span>
            </div>
          </div>
        )}

        {/* Participants */}
        {event.participants.length > 0 && (
          <div>
            <span className="text-xs text-gray-400 block mb-1.5">Katılımcılar</span>
            <div className="flex flex-wrap gap-1.5">
              {event.participants.map(p => (
                <span key={p.id} className="px-2.5 py-1 md:py-0.5 bg-gray-100 rounded-full text-xs text-gray-700 font-medium">
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* View preference */}
        <div>
          <span className="text-xs text-gray-400 block">Görünüm</span>
          <span className="text-gray-700">
            {event.view_preference === 'both' ? 'Yıllık + Aylık' :
             event.view_preference === 'yearly_only' ? 'Yalnızca Yıllık' : 'Yalnızca Aylık'}
          </span>
        </div>

        {/* Description */}
        {event.description && (
          <div>
            <span className="text-xs text-gray-400 block mb-1">Açıklama</span>
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{event.description}</p>
          </div>
        )}

        {/* Document links */}
        {event.document_links.length > 0 && (
          <div>
            <span className="text-xs text-gray-400 block mb-1">Dokümanlar</span>
            <div className="space-y-1">
              {event.document_links.map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-brand-600 hover:underline text-xs truncate"
                >
                  {url}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Follow-up notes */}
        {event.follow_up_notes && (
          <div>
            <span className="text-xs text-gray-400 block mb-1">Takip Notları</span>
            <p className="text-gray-700 text-sm whitespace-pre-wrap">{event.follow_up_notes}</p>
          </div>
        )}
      </div>

      {/* Actions — sadece düzenleme yetkisi olanlar */}
      {canEdit && (
      <div className="px-5 md:px-4 py-4 md:py-3 border-t border-slate-200 md:border-slate-300 flex gap-2">
        <button
          onClick={() => openEditEventModal(event.id)}
          className="flex-1 bg-brand-600 hover:bg-brand-700 text-white py-2.5 md:py-1.5 rounded-xl md:rounded-lg text-sm font-medium transition-colors"
        >
          Düzenle
        </button>
        <button
          onClick={handleDelete}
          className="px-4 md:px-3 py-2.5 md:py-1.5 border border-red-200 text-red-500 hover:bg-red-50 rounded-xl md:rounded-lg text-sm font-medium transition-colors"
        >
          Sil
        </button>
      </div>
      )}
    </aside>
  );
}
