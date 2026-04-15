import { useUIStore, type ViewMode } from '@/store/uiStore';
import { useAuthStore, useCanEdit } from '@/store/authStore';
import { downloadExcel } from '@/api/events';
import clsx from 'clsx';
import { TR_MONTHS, getWeekStartMonday, getWeekDays, formatTurkish, parseDateStr, toDateStr } from '@/utils/dateUtils';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUsers, getResetRequests } from '@/api/auth';

const CALENDAR_VIEWS: Array<{ key: ViewMode; label: string }> = [
  { key: 'yearly',  label: 'Yıllık' },
  { key: 'monthly', label: 'Aylık' },
  { key: 'list',    label: 'Liste' },
];

export default function TopBar() {
  const { view, setView, year, month, setYearMonth, weekStartDate, setWeekStartDate, openNewEventModal, filters, setMobileSidebarOpen } = useUIStore();
  const { user, logout } = useAuthStore();
  const canEdit = useCanEdit();
  const navigate = useNavigate();
  const [exportOpen, setExportOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const userBtnRef = useRef<HTMLButtonElement>(null);

  const [pendingCount, setPendingCount] = useState(0);
  const [resetCount, setResetCount] = useState(0);

  useEffect(() => {
    if (user?.is_admin) {
      getUsers().then(users => setPendingCount(users.filter(u => !u.is_approved).length)).catch(() => {});
      getResetRequests().then(r => setResetCount(r.length)).catch(() => {});
    }
  }, [user?.is_admin]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const monthLabel = `${TR_MONTHS[month - 1]} ${year}`;

  // Weekly view
  const weekDays = getWeekDays(weekStartDate);
  const weekEndStr = weekDays[6];

  function getWeekLabel(): string {
    const s = parseDateStr(weekStartDate);
    const e = parseDateStr(weekEndStr);
    if (s.month === e.month) {
      return `${s.day}–${e.day} ${TR_MONTHS[s.month - 1]} ${s.year}`;
    }
    if (s.year === e.year) {
      return `${s.day} ${TR_MONTHS[s.month - 1]} – ${e.day} ${TR_MONTHS[e.month - 1]} ${s.year}`;
    }
    return `${formatTurkish(weekStartDate)} – ${formatTurkish(weekEndStr)}`;
  }

  function handleExport(type: 'yearly' | 'monthly' | 'list') {
    setExportOpen(false);
    let params: Record<string, string> = {};
    if (type === 'yearly')  params = { year: String(year) };
    if (type === 'monthly') params = { month: `${year}-${String(month).padStart(2, '0')}` };
    if (type === 'list')    params = Object.fromEntries(Object.entries(filters).filter(([,v]) => v)) as Record<string, string>;
    downloadExcel(type, params);
  }

  function prevPeriod() {
    if (view === 'yearly') {
      useUIStore.getState().setYear(year - 1);
    } else if (view === 'weekly') {
      const ws = parseDateStr(weekStartDate);
      const d = new Date(ws.year, ws.month - 1, ws.day);
      d.setDate(d.getDate() - 7);
      const newStart = getWeekStartMonday(toDateStr(d.getFullYear(), d.getMonth() + 1, d.getDate()));
      setWeekStartDate(newStart);
    } else {
      const newMonth = month === 1 ? 12 : month - 1;
      const newYear  = month === 1 ? year - 1 : year;
      setYearMonth(newYear, newMonth);
    }
  }

  function nextPeriod() {
    if (view === 'yearly') {
      useUIStore.getState().setYear(year + 1);
    } else if (view === 'weekly') {
      const ws = parseDateStr(weekStartDate);
      const d = new Date(ws.year, ws.month - 1, ws.day);
      d.setDate(d.getDate() + 7);
      const newStart = getWeekStartMonday(toDateStr(d.getFullYear(), d.getMonth() + 1, d.getDate()));
      setWeekStartDate(newStart);
    } else {
      const newMonth = month === 12 ? 1 : month + 1;
      const newYear  = month === 12 ? year + 1 : year;
      setYearMonth(newYear, newMonth);
    }
  }

  return (
    <header className="h-14 bg-slate-100 border-b border-slate-300 flex items-center px-2 sm:px-4 gap-2 sm:gap-4 shrink-0 overflow-x-auto">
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

      {/* View switcher: two groups separated by a divider */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Etkinlik Takvimi grubu */}
        <div className="flex bg-gray-100 rounded-lg p-0.5 gap-0.5">
          {CALENDAR_VIEWS.map(v => (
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

        {/* GM Haftalık Program — admin veya view_group 2 olan kullanıcılar */}
        {user && (user.is_admin || user.view_group >= 2) && (
          <>
            <div className="w-px h-7 bg-gray-300 shrink-0" />
            <div className="flex bg-gray-100 rounded-lg p-0.5">
              <button
                onClick={() => setView('weekly')}
                className={clsx(
                  'px-2 sm:px-3 py-1.5 text-xs sm:text-sm rounded-md font-medium transition-colors',
                  view === 'weekly'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                )}
              >
                <span className="hidden sm:inline">GM Haftalık</span>
                <span className="sm:hidden">GM</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Period navigation */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button onClick={prevPeriod} className="p-1 sm:p-1.5 rounded hover:bg-gray-100 text-gray-500">
          ◀
        </button>
        <span className="font-semibold text-gray-800 min-w-[80px] sm:min-w-[130px] text-center text-xs sm:text-base whitespace-nowrap">
          {view === 'yearly' ? String(year) : view === 'weekly' ? getWeekLabel() : monthLabel}
        </span>
        <button onClick={nextPeriod} className="p-1 sm:p-1.5 rounded hover:bg-gray-100 text-gray-500">
          ▶
        </button>
      </div>

      <div className="flex-1" />

      {/* New event button — sadece düzenleme yetkisi olanlar, weekly view hariç */}
      {view !== 'weekly' && canEdit && (
        <button
          onClick={openNewEventModal}
          className="flex items-center gap-1 sm:gap-1.5 bg-brand-600 hover:bg-brand-700 text-white px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors shrink-0"
        >
          <span className="text-lg leading-none">+</span>
          <span className="hidden sm:inline">Yeni Etkinlik</span>
        </button>
      )}

      {/* Export menu — hidden on weekly view */}
      {view !== 'weekly' && (
        <div className="shrink-0">
          <button
            ref={exportBtnRef}
            onClick={() => setExportOpen(p => !p)}
            className="flex items-center gap-1 sm:gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors"
          >
            <span>⬇</span>
            <span className="hidden sm:inline">Excel İndir</span>
          </button>
          {exportOpen && <ExportDropdown btnRef={exportBtnRef} year={year} monthLabel={monthLabel} onExport={handleExport} onClose={() => setExportOpen(false)} />}
        </div>
      )}

      {/* User menu */}
      {user && (
        <div className="shrink-0 relative">
          <button
            ref={userBtnRef}
            onClick={() => setUserMenuOpen(p => !p)}
            className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-[11px] font-bold hover:bg-blue-700 transition-colors"
            title={user.display_name}
          >
            {getInitials(user.display_name)}
          </button>
          {(pendingCount + resetCount) > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center ring-2 ring-slate-100">
              {pendingCount + resetCount}
            </span>
          )}
          {userMenuOpen && <UserDropdown btnRef={userBtnRef} user={user} isAdmin={!!user.is_admin} badgeCount={pendingCount + resetCount} onAdmin={() => { setUserMenuOpen(false); useUIStore.getState().setAdminPanelOpen(true); }} onLogout={() => { setUserMenuOpen(false); handleLogout(); }} onClose={() => setUserMenuOpen(false)} />}
        </div>
      )}
    </header>
  );
}

function ExportDropdown({ btnRef, year, monthLabel, onExport, onClose }: {
  btnRef: React.RefObject<HTMLButtonElement | null>;
  year: number;
  monthLabel: string;
  onExport: (type: 'yearly' | 'monthly' | 'list') => void;
  onClose: () => void;
}) {
  const rect = btnRef.current?.getBoundingClientRect();
  const top = (rect?.bottom ?? 0) + 4;
  const right = window.innerWidth - (rect?.right ?? 0);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="fixed bg-white border border-gray-200 rounded-lg shadow-lg z-50 w-52 py-1"
        style={{ top, right }}
      >
        <button onClick={() => onExport('yearly')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">
          Yıllık Takvim ({year})
        </button>
        <button onClick={() => onExport('monthly')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">
          Aylık Takvim ({monthLabel})
        </button>
        <button onClick={() => onExport('list')} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">
          Filtrelenmiş Liste
        </button>
      </div>
    </>
  );
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase())
    .join('');
}

function UserDropdown({ btnRef, user, isAdmin, badgeCount, onAdmin, onLogout, onClose }: {
  btnRef: React.RefObject<HTMLButtonElement | null>;
  user: { display_name: string; username: string; email?: string | null };
  isAdmin: boolean;
  badgeCount: number;
  onAdmin: () => void;
  onLogout: () => void;
  onClose: () => void;
}) {
  const rect = btnRef.current?.getBoundingClientRect();
  const top = (rect?.bottom ?? 0) + 4;
  const right = window.innerWidth - (rect?.right ?? 0);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="fixed bg-white border border-gray-200 rounded-lg shadow-lg z-50 w-56 py-1"
        style={{ top, right }}
      >
        <div className="px-4 py-2 border-b border-gray-100">
          <p className="text-sm font-medium text-gray-900">{user.display_name}</p>
          {user.email && <p className="text-xs text-gray-500">{user.email}</p>}
        </div>
        {isAdmin && (
          <button
            onClick={onAdmin}
            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center justify-between"
          >
            <span>Admin Paneli</span>
            {badgeCount > 0 && (
              <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{badgeCount}</span>
            )}
          </button>
        )}
        <button
          onClick={onLogout}
          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
        >
          Çıkış Yap
        </button>
      </div>
    </>
  );
}
