import { useState } from 'react';
import { useCreateEvent, useUpdateEvent } from '@/api/events';
import { useUIStore } from '@/store/uiStore';
import {
  CATEGORIES, STATUSES, PARTICIPATION_LEVELS,
  VIEW_PREFERENCES, PARTICIPANT_TYPES
} from '@/constants/categories';
import type { Event, CreateEventDTO, ParticipantType, EventCategory, EventStatus, ViewPreference } from '@/types/event';

interface Props {
  event?: Event;
  onClose: () => void;
}

interface ParticipantInput {
  name: string;
  type: ParticipantType;
}

function initParticipationSelect(level: string | null): string {
  if (!level) return '';
  if (PARTICIPATION_LEVELS.includes(level)) return level;
  return 'Diğer';
}

function initParticipationCustom(level: string | null): string {
  if (!level) return '';
  if (PARTICIPATION_LEVELS.includes(level)) return '';
  return level;
}

export default function EventForm({ event, onClose }: Props) {
  const { year, month } = useUIStore();
  const defaultDate = `${year}-${String(month).padStart(2, '0')}-01`;

  const [form, setForm] = useState({
    title: event?.title ?? '',
    start_date: event?.start_date ?? defaultDate,
    end_date: event?.end_date ?? defaultDate,
    category: event?.category ?? 'toplanti_diyalog',
    city: event?.city ?? '',
    country: event?.country ?? '',
    status: event?.status ?? 'taslak',
    description: event?.description ?? '',
    view_preference: event?.view_preference ?? 'both',
    follow_up_notes: event?.follow_up_notes ?? '',
    document_links: event?.document_links.join('\n') ?? '',
  });

  const [participationSelect, setParticipationSelect] = useState(
    initParticipationSelect(event?.participation_level ?? null)
  );
  const [participationCustom, setParticipationCustom] = useState(
    initParticipationCustom(event?.participation_level ?? null)
  );

  const [participants, setParticipants] = useState<ParticipantInput[]>(
    event?.participants.map(p => ({ name: p.name, type: p.type })) ?? []
  );
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantType, setNewParticipantType] = useState<ParticipantType>('kisi');
  const [errors, setErrors] = useState<string[]>([]);

  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const isLoading = createEvent.isPending || updateEvent.isPending;

  function set<K extends keyof typeof form>(key: K, val: (typeof form)[K]) {
    setForm(prev => ({ ...prev, [key]: val }));
  }

  function addParticipant() {
    if (!newParticipantName.trim()) return;
    setParticipants(prev => [...prev, { name: newParticipantName.trim(), type: newParticipantType }]);
    setNewParticipantName('');
  }

  function removeParticipant(idx: number) {
    setParticipants(prev => prev.filter((_, i) => i !== idx));
  }

  function resolveParticipationLevel(): string | null {
    if (!participationSelect) return null;
    if (participationSelect === 'Diğer') return participationCustom.trim() || 'Diğer';
    return participationSelect;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);

    if (!form.title.trim()) { setErrors(['Başlık zorunludur']); return; }
    if (!form.start_date) { setErrors(['Başlangıç tarihi zorunludur']); return; }
    if (!form.end_date) { setErrors(['Bitiş tarihi zorunludur']); return; }
    if (form.end_date < form.start_date) { setErrors(['Bitiş tarihi başlangıçtan önce olamaz']); return; }

    const dto: CreateEventDTO = {
      title: form.title.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      category: form.category as CreateEventDTO['category'],
      city: form.city || null,
      country: form.country || null,
      participation_level: resolveParticipationLevel(),
      status: form.status as CreateEventDTO['status'],
      color: null,
      description: form.description || null,
      document_links: form.document_links
        ? form.document_links.split('\n').map(s => s.trim()).filter(Boolean)
        : [],
      view_preference: form.view_preference as CreateEventDTO['view_preference'],
      follow_up_notes: form.follow_up_notes || null,
      participants,
    };

    try {
      if (event) {
        await updateEvent.mutateAsync({ id: event.id, dto });
      } else {
        await createEvent.mutateAsync(dto);
      }
      onClose();
    } catch (err) {
      setErrors([String(err)]);
    }
  }

  const inputCls = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent';
  const labelCls = 'block text-xs font-semibold text-gray-600 mb-1';

  return (
    <form onSubmit={handleSubmit} className="px-4 sm:px-6 py-4 space-y-4">
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          {errors.map((e, i) => <p key={i} className="text-sm text-red-600">{e}</p>)}
        </div>
      )}

      {/* Title */}
      <div>
        <label className={labelCls}>Başlık *</label>
        <input
          type="text"
          value={form.title}
          onChange={e => set('title', e.target.value)}
          placeholder="Etkinlik başlığı..."
          className={inputCls}
          required
        />
      </div>

      {/* Date range */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Başlangıç Tarihi *</label>
          <input
            type="date"
            value={form.start_date}
            onChange={e => { set('start_date', e.target.value); if (e.target.value > form.end_date) set('end_date', e.target.value); }}
            className={inputCls}
            required
          />
        </div>
        <div>
          <label className={labelCls}>Bitiş Tarihi *</label>
          <input
            type="date"
            value={form.end_date}
            min={form.start_date}
            onChange={e => set('end_date', e.target.value)}
            className={inputCls}
            required
          />
        </div>
      </div>

      {/* Category & status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Kategori</label>
          <select value={form.category} onChange={e => set('category', e.target.value as EventCategory)} className={inputCls}>
            {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Durum</label>
          <select value={form.status} onChange={e => set('status', e.target.value as EventStatus)} className={inputCls}>
            {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* Location */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Şehir</label>
          <input type="text" value={form.city} onChange={e => set('city', e.target.value)} placeholder="Şehir..." className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Ülke</label>
          <input type="text" value={form.country} onChange={e => set('country', e.target.value)} placeholder="Ülke..." className={inputCls} />
        </div>
      </div>

      {/* Participation level */}
      <div>
        <label className={labelCls}>Katılım Düzeyi</label>
        <select
          value={participationSelect}
          onChange={e => {
            setParticipationSelect(e.target.value);
            if (e.target.value !== 'Diğer') setParticipationCustom('');
          }}
          className={inputCls}
        >
          <option value="">— Seçiniz (opsiyonel) —</option>
          {PARTICIPATION_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        {participationSelect === 'Diğer' && (
          <input
            type="text"
            value={participationCustom}
            onChange={e => setParticipationCustom(e.target.value)}
            placeholder="Katılım düzeyini giriniz..."
            className={inputCls + ' mt-2'}
          />
        )}
      </div>

      {/* View preference */}
      <div>
        <label className={labelCls}>Görünüm Tercihi</label>
        <select value={form.view_preference} onChange={e => set('view_preference', e.target.value as ViewPreference)} className={inputCls}>
          {VIEW_PREFERENCES.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
        </select>
      </div>

      {/* Participants */}
      <div>
        <label className={labelCls}>Katılımcılar</label>
        {participants.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {participants.map((p, i) => (
              <span key={i} className="flex items-center gap-1 bg-gray-100 rounded-full px-2 py-0.5 text-xs text-gray-700">
                {p.name}
                <span className="text-gray-400">({PARTICIPANT_TYPES.find(t => t.value === p.type)?.label})</span>
                <button type="button" onClick={() => removeParticipant(i)} className="text-gray-400 hover:text-red-500 ml-0.5">×</button>
              </span>
            ))}
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newParticipantName}
            onChange={e => setNewParticipantName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addParticipant())}
            placeholder="Kurum, kişi veya ülke adı..."
            className={inputCls + ' flex-1'}
          />
          <div className="flex gap-2">
            <select value={newParticipantType} onChange={e => setNewParticipantType(e.target.value as ParticipantType)} className="border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none flex-1 sm:flex-none">
              {PARTICIPANT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <button type="button" onClick={addParticipant} className="bg-gray-100 hover:bg-gray-200 rounded-lg px-3 py-2 text-sm font-medium">
              Ekle
            </button>
          </div>
        </div>
      </div>

      {/* Description */}
      <div>
        <label className={labelCls}>Açıklama</label>
        <textarea
          value={form.description}
          onChange={e => set('description', e.target.value)}
          rows={3}
          placeholder="Etkinlik hakkında notlar..."
          className={inputCls + ' resize-none'}
        />
      </div>

      {/* Document links */}
      <div>
        <label className={labelCls}>Doküman Bağlantıları (her satıra bir URL)</label>
        <textarea
          value={form.document_links}
          onChange={e => set('document_links', e.target.value)}
          rows={2}
          placeholder="https://..."
          className={inputCls + ' resize-none font-mono text-xs'}
        />
      </div>

      {/* Follow-up notes */}
      <div>
        <label className={labelCls}>Takip Notları</label>
        <textarea
          value={form.follow_up_notes}
          onChange={e => set('follow_up_notes', e.target.value)}
          rows={2}
          placeholder="Takip gerektiren hususlar..."
          className={inputCls + ' resize-none'}
        />
      </div>

      {/* Footer */}
      <div className="flex gap-3 pt-2 pb-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-700 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white py-2 rounded-xl text-sm font-medium transition-colors"
        >
          {isLoading ? 'Kaydediliyor...' : event ? 'Güncelle' : 'Kaydet'}
        </button>
      </div>
    </form>
  );
}
