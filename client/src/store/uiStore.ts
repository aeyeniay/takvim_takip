import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EventFilters } from '@/types/event';
import { getWeekStartMonday, toDateStr } from '@/utils/dateUtils';

export type ViewMode = 'yearly' | 'monthly' | 'weekly' | 'list';

const nowForWeek = new Date();
const initialWeekStart = getWeekStartMonday(
  toDateStr(nowForWeek.getFullYear(), nowForWeek.getMonth() + 1, nowForWeek.getDate())
);

interface UIState {
  view: ViewMode;
  year: number;
  month: number; // 1-12
  weekStartDate: string; // YYYY-MM-DD (always a Monday)
  filters: EventFilters;
  selectedEventId: number | null;
  isEventModalOpen: boolean;
  editingEventId: number | null;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  adminPanelOpen: boolean;

  setView: (v: ViewMode) => void;
  setYear: (y: number) => void;
  setMonth: (m: number) => void;
  setYearMonth: (y: number, m: number) => void;
  setWeekStartDate: (d: string) => void;
  setFilters: (f: Partial<EventFilters>) => void;
  clearFilters: () => void;
  selectEvent: (id: number | null) => void;
  openNewEventModal: () => void;
  openEditEventModal: (id: number) => void;
  closeEventModal: () => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setAdminPanelOpen: (open: boolean) => void;
}

const now = new Date();

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      view: 'yearly',
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      weekStartDate: initialWeekStart,
      filters: {},
      selectedEventId: null,
      isEventModalOpen: false,
      editingEventId: null,
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      adminPanelOpen: false,

      setView: (v) => set({ view: v }),
      setYear: (y) => set({ year: y }),
      setMonth: (m) => set({ month: m }),
      setYearMonth: (y, m) => set({ year: y, month: m }),
      setWeekStartDate: (d) => set({ weekStartDate: d }),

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
      setAdminPanelOpen: (open) => set({ adminPanelOpen: open }),
    }),
    {
      name: 'takvim-ui',
      partialize: (state) => ({
        view: state.view,
        year: state.year,
        month: state.month,
        filters: state.filters,
        weekStartDate: state.weekStartDate,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
