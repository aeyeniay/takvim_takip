import { useState } from 'react';
import { useEvents, useDeleteEvent } from '@/api/events';
import { useUIStore } from '@/store/uiStore';
import { useCanEdit } from '@/store/authStore';
import { CATEGORY_MAP, STATUS_MAP } from '@/constants/categories';
import { formatTurkish, TR_MONTHS } from '@/utils/dateUtils';
import { getEventColor, contrastColor } from '@/utils/colorUtils';
import type { Event } from '@/types/event';
import clsx from 'clsx';

type SortKey = 'start_date' | 'title' | 'status' | 'category';

export default function EventTable() {
  const { filters, year, month, selectEvent, openEditEventModal } = useUIStore();
  const canEdit = useCanEdit();
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;
  const { data: events = [], isLoading } = useEvents({ ...filters, month: monthStr });
  const deleteEvent = useDeleteEvent();

  const [sortKey, setSortKey] = useState<SortKey>('start_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  }

  const sorted = [...events].sort((a, b) => {
    const av = a[sortKey as keyof Event];
    const bv = b[sortKey as keyof Event];
    const cmp = String(av ?? '').localeCompare(String(bv ?? ''), 'tr');
    return sortDir === 'asc' ? cmp : -cmp;
  });

  async function handleDelete(ev: Event) {
    if (!confirm(`"${ev.title}" silinsin mi?`)) return;
    await deleteEvent.mutateAsync(ev.id);
  }

  const SortIcon = ({ k }: { k: SortKey }) => (
    <span className={clsx('ml-1 text-xs', sortKey === k ? 'text-brand-600' : 'text-gray-300')}>
      {sortKey === k ? (sortDir === 'asc' ? '▲' : '▼') : '⇅'}
    </span>
  );

  const thCls = 'px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-50 select-none';

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Yükleniyor...</div>;
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-semibold text-gray-800 text-sm sm:text-base">
          Etkinlik Listesi — <span className="text-brand-600">{TR_MONTHS[month - 1]} {year}</span>
        </h2>
        <span className="text-xs sm:text-sm text-gray-400">{events.length} etkinlik</span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className={thCls} onClick={() => toggleSort('title')}>Başlık <SortIcon k="title" /></th>
              <th className={thCls} onClick={() => toggleSort('start_date')}>Tarih <SortIcon k="start_date" /></th>
              <th className={thCls + ' hidden md:table-cell'} onClick={() => toggleSort('category')}>Kategori <SortIcon k="category" /></th>
              <th className={thCls + ' hidden lg:table-cell'}>Yer</th>
              <th className={thCls + ' hidden lg:table-cell'}>Katılım</th>
              <th className={thCls} onClick={() => toggleSort('status')}>Durum <SortIcon k="status" /></th>
              {canEdit && <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider w-36">İşlemler</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {sorted.map(ev => {
              const bg = getEventColor(ev);
              const fg = contrastColor(bg);
              const catInfo = CATEGORY_MAP[ev.category];
              const statusInfo = STATUS_MAP[ev.status];
              const isSingle = ev.start_date === ev.end_date;

              return (
                <tr key={ev.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-3 py-2.5">
                    <button
                      onClick={() => selectEvent(ev.id)}
                      className="text-left hover:text-brand-600 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: bg }} />
                        <span className="text-sm font-medium text-gray-800 line-clamp-2">{ev.title}</span>
                      </div>
                      {ev.participants.length > 0 && (
                        <div className="text-xs text-gray-400 mt-0.5 ml-4">
                          {ev.participants.map(p => p.name).join(', ')}
                        </div>
                      )}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="text-sm text-gray-700">{formatTurkish(ev.start_date)}</div>
                    {!isSingle && (
                      <div className="text-xs text-gray-400">→ {formatTurkish(ev.end_date)}</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 hidden md:table-cell">
                    <span
                      className="px-2 py-0.5 rounded-full text-xs font-medium"
                      style={{ backgroundColor: bg, color: fg }}
                    >
                      {catInfo?.label}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 hidden lg:table-cell">
                    <span className="text-sm text-gray-600">
                      {[ev.city, ev.country].filter(Boolean).join(', ') || '—'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 hidden lg:table-cell">
                    <span className="text-sm text-gray-600">{ev.participation_level || '—'}</span>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span
                      className="px-2 py-0.5 rounded-full text-xs font-medium"
                      style={{ backgroundColor: statusInfo?.color ?? '#e5e7eb' }}
                    >
                      {statusInfo?.label}
                    </span>
                  </td>
                  {canEdit && (
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEditEventModal(ev.id)}
                        className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        Düzenle
                      </button>
                      <button
                        onClick={() => handleDelete(ev)}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-semibold transition-colors"
                      >
                        Sil
                      </button>
                    </div>
                  </td>
                  )}
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-gray-400 text-sm">
                  Etkinlik bulunamadı. Yeni etkinlik eklemek için "Yeni Etkinlik" butonunu kullanın.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
