import { useUIStore, type ViewMode } from '@/store/uiStore';
import { buildExportUrl } from '@/api/events';
import clsx from 'clsx';
import { TR_MONTHS } from '@/utils/dateUtils';
import { useState } from 'react';

const VIEWS: Array<{ key: ViewMode; label: string }> = [
  { key: 'yearly',  label: 'Yıllık' },
  { key: 'monthly', label: 'Aylık' },
  { key: 'list',    label: 'Liste' },
];

export default function TopBar() {
  const { view, setView, year, month, setYearMonth, openNewEventModal, filters, setMobileSidebarOpen } = useUIStore();
  const [exportOpen, setExportOpen] = useState(false);

  const monthLabel = `${TR_MONTHS[month - 1]} ${year}`;

  function handleExport(type: 'yearly' | 'monthly' | 'list') {
    setExportOpen(false);
    let params: Record<string, string> = {};
    if (type === 'yearly')  params = { year: String(year) };
    if (type === 'monthly') params = { month: `${year}-${String(month).padStart(2, '0')}` };
    if (type === 'list')    params = Object.fromEntries(Object.entries(filters).filter(([,v]) => v)) as Record<string, string>;
    window.open(buildExportUrl(type, params), '_blank');
  }

  function prevPeriod() {
    if (view === 'yearly') {
      useUIStore.getState().setYear(year - 1);
    } else {
      const newMonth = month === 1 ? 12 : month - 1;
      const newYear  = month === 1 ? year - 1 : year;
      setYearMonth(newYear, newMonth);
    }
  }

  function nextPeriod() {
    if (view === 'yearly') {
      useUIStore.getState().setYear(year + 1);
    } else {
      const newMonth = month === 12 ? 1 : month + 1;
      const newYear  = month === 12 ? year + 1 : year;
      setYearMonth(newYear, newMonth);
    }
  }

  return (
    <header className="h-14 bg-slate-100 border-b border-slate-300 flex items-center px-2 sm:px-4 gap-2 sm:gap-4 shrink-0">
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileSidebarOpen(true)}
        className="md:hidden p-1.5 rounded hover:bg-gray-200 text-gray-600"
        title="Menü"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* View switcher */}
      <div className="flex bg-gray-100 rounded-lg p-0.5 gap-0.5">
        {VIEWS.map(v => (
          <button
            key={v.key}
            onClick={() => setView(v.key)}
            className={clsx(
              'px-2 sm:px-3 py-1.5 text-xs sm:text-sm rounded-md font-medium transition-colors',
              view === v.key
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-800'
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Period navigation */}
      <div className="flex items-center gap-1 sm:gap-2">
        <button onClick={prevPeriod} className="p-1 sm:p-1.5 rounded hover:bg-gray-100 text-gray-500">
          ◀
        </button>
        <span className="font-semibold text-gray-800 min-w-[80px] sm:min-w-[130px] text-center text-xs sm:text-base">
          {view === 'yearly' ? String(year) : monthLabel}
        </span>
        <button onClick={nextPeriod} className="p-1 sm:p-1.5 rounded hover:bg-gray-100 text-gray-500">
          ▶
        </button>
      </div>

      <div className="flex-1" />

      {/* New event button */}
      <button
        onClick={openNewEventModal}
        className="flex items-center gap-1 sm:gap-1.5 bg-brand-600 hover:bg-brand-700 text-white px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors"
      >
        <span className="text-lg leading-none">+</span>
        <span className="hidden sm:inline">Yeni Etkinlik</span>
      </button>

      {/* Export menu */}
      <div className="relative">
        <button
          onClick={() => setExportOpen(p => !p)}
          className="flex items-center gap-1 sm:gap-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors"
        >
          <span>⬇</span>
          <span className="hidden sm:inline">Excel İndir</span>
        </button>
        {exportOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
            <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 w-52 py-1">
              <button onClick={() => handleExport('yearly')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">
                Yıllık Takvim ({year})
              </button>
              <button onClick={() => handleExport('monthly')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">
                Aylık Takvim ({monthLabel})
              </button>
              <button onClick={() => handleExport('list')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">
                Filtrelenmiş Liste
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
