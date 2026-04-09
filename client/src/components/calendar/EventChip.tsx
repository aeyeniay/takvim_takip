import { getEventColor, contrastColor } from '@/utils/colorUtils';
import { useUIStore } from '@/store/uiStore';
import type { Event } from '@/types/event';
import clsx from 'clsx';

interface Props {
  event: Event;
}

export default function EventChip({ event }: Props) {
  const { selectEvent, selectedEventId } = useUIStore();
  const bg = getEventColor(event);
  const fg = contrastColor(bg);
  const isSelected = selectedEventId === event.id;
  const locationParts = [event.city, event.country].filter(Boolean);

  const participantNames = event.participants.map(p => p.name);

  return (
    <div
      onClick={e => { e.stopPropagation(); selectEvent(event.id === selectedEventId ? null : event.id); }}
      className={clsx(
        'rounded cursor-pointer transition-all px-1 sm:px-1.5 py-0.5 sm:py-1 mb-0.5 sm:mb-1 leading-tight w-full overflow-hidden',
        isSelected && 'ring-2 ring-offset-1 ring-gray-700'
      )}
      style={{ backgroundColor: bg, color: fg }}
    >
      {/* Mobilde sadece başlık (truncated), desktop'ta tam detay */}
      <div className="text-[10px] sm:text-sm font-semibold truncate sm:whitespace-normal sm:break-words">{event.title}</div>

      {/* Detaylar sadece desktop'ta */}
      {event.participation_level && (
        <div className="hidden sm:block text-xs mt-0.5 opacity-90">
          Katılım: <span className="font-medium">{event.participation_level}</span>
        </div>
      )}

      {locationParts.length > 0 && (
        <div className="hidden sm:block text-xs opacity-80">
          Yer: {locationParts.join(', ')}
        </div>
      )}

      {participantNames.length > 0 && (
        <div className="hidden sm:block text-xs opacity-75">
          {participantNames.join(', ')}
        </div>
      )}
    </div>
  );
}
