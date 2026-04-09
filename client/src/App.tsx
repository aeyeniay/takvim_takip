import AppShell from '@/components/layout/AppShell';
import EventModal from '@/components/event/EventModal';
import { useUIStore } from '@/store/uiStore';

export default function App() {
  const isOpen = useUIStore(s => s.isEventModalOpen);
  return (
    <>
      <AppShell />
      {isOpen && <EventModal />}
    </>
  );
}
