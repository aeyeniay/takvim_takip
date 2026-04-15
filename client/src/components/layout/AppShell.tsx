import Sidebar from './Sidebar';
import TopBar from './TopBar';
import YearlyView from '@/components/calendar/YearlyView';
import MonthlyView from '@/components/calendar/MonthlyView';
import WeeklyView from '@/components/calendar/WeeklyView';
import EventTable from '@/components/list/EventTable';
import EventDetailPanel from '@/components/event/EventDetailPanel';
import { useUIStore } from '@/store/uiStore';

export default function AppShell() {
  const view = useUIStore(s => s.view);
  const selectedId = useUIStore(s => s.selectedEventId);
  const selectEvent = useUIStore(s => s.selectEvent);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      <MobileSidebarOverlay />

      <div className="flex flex-col flex-1 min-w-0">
        <TopBar />
        <main className="flex flex-1 overflow-hidden relative">
          <div className="flex-1 overflow-auto p-2 sm:p-4">
            {view === 'yearly'  && <YearlyView />}
            {view === 'monthly' && <MonthlyView />}
            {view === 'weekly'  && <WeeklyView />}
            {view === 'list'    && <EventTable />}
          </div>

          {/* Desktop detail panel */}
          {selectedId !== null && (
            <div className="hidden md:block">
              <EventDetailPanel eventId={selectedId} />
            </div>
          )}

          {/* Mobile detail panel overlay — centered modal card */}
          {selectedId !== null && (
            <div className="md:hidden fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => selectEvent(null)} />
              <div className="relative w-full sm:max-w-sm max-h-[90vh] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl animate-slide-up">
                <EventDetailPanel eventId={selectedId} />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function MobileSidebarOverlay() {
  const mobileSidebarOpen = useUIStore(s => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUIStore(s => s.setMobileSidebarOpen);

  if (!mobileSidebarOpen) return null;

  return (
    <div className="md:hidden fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/40" onClick={() => setMobileSidebarOpen(false)} />
      <div className="relative w-72 max-w-[85vw] shrink-0">
        <Sidebar mobile onClose={() => setMobileSidebarOpen(false)} />
      </div>
    </div>
  );
}
