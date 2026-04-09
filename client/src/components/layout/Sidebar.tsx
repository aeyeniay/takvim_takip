import { useUIStore } from '@/store/uiStore';
import { TR_MONTHS } from '@/utils/dateUtils';
import { CATEGORIES, STATUSES, PARTICIPATION_LEVELS } from '@/constants/categories';
import type { EventFilters } from '@/types/event';
import clsx from 'clsx';

interface Props {
  mobile?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ mobile, onClose }: Props) {
  const { year, month, setYearMonth, setYear, filters, setFilters, clearFilters, setView, sidebarCollapsed, toggleSidebar } = useUIStore();

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  // In mobile mode, always show expanded
  const collapsed = mobile ? false : sidebarCollapsed;

  function toggleFilter(key: keyof EventFilters, value: string) {
    const current = filters[key] ?? '';
    const parts = current ? current.split(',') : [];
    const idx = parts.indexOf(value);
    if (idx === -1) parts.push(value);
    else parts.splice(idx, 1);
    setFilters({ [key]: parts.join(',') || undefined });
  }

  function isActive(key: keyof EventFilters, value: string) {
    return (filters[key] ?? '').split(',').includes(value);
  }

  function handleMonthClick(idx: number) {
    setYearMonth(year, idx + 1);
    setView('monthly');
    onClose?.();
  }

  return (
    <aside
      className={clsx(
        'relative bg-slate-800 flex flex-col shrink-0 overflow-hidden h-full',
        mobile ? 'w-full' : 'transition-all duration-300',
        !mobile && (collapsed ? 'w-10' : 'w-64')
      )}
    >
      {/* Logo + başlık + toggle butonu */}
      <div className={clsx(
        'border-b border-slate-700 shrink-0',
        collapsed ? 'flex justify-center py-3' : 'px-4 pt-2 pb-4'
      )}>
        {collapsed ? (
          <button
            onClick={toggleSidebar}
            title="Menüyü Aç"
            className="p-1.5 rounded-lg bg-slate-700 border border-slate-500 hover:bg-slate-600 hover:border-slate-400 text-white transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="rotate-180">
              <rect x="1" y="2" width="2" height="12" rx="1" fill="currentColor" opacity="0.6" />
              <path d="M10 4L6.5 8L10 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <>
            {/* Logo + buton aynı satırda */}
            <div className="flex items-start justify-between mb-3">
              <img src="/COP31_logo.png" alt="COP31" className="h-20 object-contain" style={{ maxWidth: 'calc(100% - 3rem)' }} />
              {mobile ? (
                <button
                  onClick={onClose}
                  title="Menüyü Kapat"
                  className="mt-1 p-1.5 rounded-lg bg-slate-700 border border-slate-500 hover:bg-slate-600 hover:border-slate-400 text-white transition-colors shrink-0"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6 6L14 14M14 6L6 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              ) : (
                <button
                  onClick={toggleSidebar}
                  title="Menüyü Kapat"
                  className="mt-1 p-1.5 rounded-lg bg-slate-700 border border-slate-500 hover:bg-slate-600 hover:border-slate-400 text-white transition-colors shrink-0"
                >
                  <svg width="20" height="20" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="1" y="2" width="2" height="12" rx="1" fill="currentColor" opacity="0.6" />
                    <path d="M10 4L6.5 8L10 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">Takvim Takip</h1>
            <p className="text-xs text-slate-400">COP31 Etkinlik Yönetimi</p>
          </>
        )}
      </div>

      {!collapsed && (
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Year navigation */}
          <div className="px-4 py-3 border-b border-slate-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Yıl</span>
              <div className="flex gap-1 items-center">
                <button onClick={() => setYear(year - 1)} className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-sm transition-colors">◀</button>
                <span className="font-bold text-white px-1">{year}</span>
                <button onClick={() => setYear(year + 1)} className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-sm transition-colors">▶</button>
              </div>
            </div>

            {/* Month list */}
            <div className="grid grid-cols-3 gap-1">
              {TR_MONTHS.map((m, idx) => (
                <button
                  key={m}
                  onClick={() => handleMonthClick(idx)}
                  className={clsx(
                    'text-xs py-1 px-1 rounded text-center transition-colors',
                    month === idx + 1
                      ? 'bg-brand-600 text-white font-semibold'
                      : 'hover:bg-slate-700 text-slate-300 hover:text-white'
                  )}
                >
                  {m.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Filters */}
          <div className="flex-1 px-4 py-3 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Filtreler</span>
              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="text-xs text-red-400 hover:text-red-300 transition-colors">
                  Temizle ({activeFilterCount})
                </button>
              )}
            </div>

            {/* Search */}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Arama</label>
              <input
                type="text"
                placeholder="Başlık, katılımcı, ülke..."
                value={filters.q ?? ''}
                onChange={e => setFilters({ q: e.target.value || undefined })}
                className="w-full text-sm bg-slate-700 border border-slate-600 text-slate-100 placeholder-slate-400 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Kategori</label>
              <div className="space-y-1">
                {CATEGORIES.map(cat => (
                  <label key={cat.value} className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={isActive('category', cat.value)}
                      onChange={() => toggleFilter('category', cat.value)}
                      className="rounded accent-brand-500"
                    />
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="text-xs text-slate-300 group-hover:text-white transition-colors">{cat.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Durum</label>
              <div className="space-y-1">
                {STATUSES.map(s => (
                  <label key={s.value} className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={isActive('status', s.value)}
                      onChange={() => toggleFilter('status', s.value)}
                      className="rounded accent-brand-500"
                    />
                    <span className="text-xs text-slate-300 group-hover:text-white transition-colors">{s.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Participation Level */}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Katılım Düzeyi</label>
              <select
                value={filters.level ?? ''}
                onChange={e => setFilters({ level: e.target.value || undefined })}
                className="w-full text-sm bg-slate-700 border border-slate-600 text-slate-100 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">Tümü</option>
                {PARTICIPATION_LEVELS.map(l => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

          </div>

          {/* İletişim bilgileri */}
          <div className="mt-auto px-4 py-5 border-t border-slate-700 text-center">
            <p className="text-xs text-slate-300 leading-relaxed text-center">
              Bilgi ve Talepler için
            </p>
            <p className="text-sm text-white font-bold text-center mt-2">
              Ahmet Erdem Yeniay
            </p>
            <p className="text-xs text-slate-300 text-center mt-1">
              COP31 Başkanlık Ofisi
            </p>
            <a
              href="https://eposta.csb.gov.tr"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-[10px] text-white bg-brand-600 hover:bg-brand-500 text-center mt-2 py-1 px-2 rounded-md transition-colors"
            >
              ahmet.yeniay@cop31.tr
            </a>
          </div>
        </div>
      )}
    </aside>
  );
}
