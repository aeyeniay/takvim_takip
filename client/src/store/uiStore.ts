import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EventFilters } from '@/types/event';

export type ViewMode = 'yearly' | 'monthly' | 'list';

interface UIState {
  view: ViewMode;
  year: number;
  month: number; // 1-12
  filters: EventFilters;
  selectedEventId: number | null;
  isEventModalOpen: boolean;
  editingEventId: number | null;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;

  setView: (v: ViewMode) => void;
  setYear: (y: number) => void;
  setMonth: (m: number) => void;
  setYearMonth: (y: number, m: number) => void;
  setFilters: (f: Partial<EventFilters>) => void;
  clearFilters: () => void;
  selectEvent: (id: number | null) => void;
  openNewEventModal: () => void;
  openEditEventModal: (id: number) => void;
  closeEventModal: () => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
}

const now = new Date();

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      view: 'yearly',
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      filters: {},
      selectedEventId: null,
      isEventModalOpen: false,
      editingEventId: null,
      sidebarCollapsed: false,
      mobileSidebarOpen: false,

      setView: (v) => set({ view: v }),
      setYear: (y) => set({ year: y }),
      setMonth: (m) => set({ month: m }),
      setYearMonth: (y, m) => set({ year: y, month: m }),

      setFilters: (f) =>
        set(state => ({
          filters: { ...state.filters, ...f },
        })),
      clearFilters: () => set({ filters: {} }),

      selectEvent: (id) => set({ selectedEventId: id }),

      openNewEventModal: () =>
        set({ isEventModalOpen: true, editingEventId: null }),

      openEditEventModal: (id) =>
        set({ isEventModalOpen: true, editingEventId: id }),

      closeEventModal: () =>
        set({ isEventModalOpen: false, editingEventId: null }),

      toggleSidebar: () =>
        set(state => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
    }),
    {
      name: 'takvim-ui',
      partialize: (state) => ({
        view: state.view,
        year: state.year,
        month: state.month,
        filters: state.filters,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
