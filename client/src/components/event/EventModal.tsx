import { useUIStore } from '@/store/uiStore';
import EventForm from './EventForm';
import { useEvent } from '@/api/events';

export default function EventModal() {
  const { closeEventModal, editingEventId } = useUIStore();
  const { data: event, isLoading } = useEvent(editingEventId);

  const isEdit = editingEventId !== null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeEventModal} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">
            {isEdit ? 'Etkinliği Düzenle' : 'Yeni Etkinlik'}
          </h2>
          <button onClick={closeEventModal} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {isEdit && isLoading ? (
            <div className="flex items-center justify-center h-48 text-gray-400">Yükleniyor...</div>
          ) : (
            <EventForm event={isEdit ? event : undefined} onClose={closeEventModal} />
          )}
        </div>
      </div>
    </div>
  );
}
