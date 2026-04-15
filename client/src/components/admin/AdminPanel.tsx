import { useState, useEffect } from 'react';
import { User, UserRole } from '@/types/user';
import {
  getUsers, approveUser, rejectUser, deleteUser,
  toggleAdmin, updateUserRole, updateUserViewGroup,
  adminResetPassword,
  getResetRequests, resolveResetRequest as resolveResetReq,
  type ResetRequest
} from '@/api/auth';
import { useAuthStore } from '@/store/authStore';

interface Props {
  onClose: () => void;
}

export default function AdminPanel({ onClose }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [resetRequests, setResetRequests] = useState<ResetRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'pending' | 'resets'>('all');
  const [saved, setSaved] = useState('');
  const currentUser = useAuthStore(s => s.user);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [u, r] = await Promise.all([getUsers(), getResetRequests()]);
      setUsers(u);
      setResetRequests(r);
    } catch {}
    setLoading(false);
  }

  function showSaved(msg: string) {
    setSaved(msg);
    setTimeout(() => setSaved(''), 2000);
  }

  async function handleApprove(id: number, role: UserRole, viewGroup: number) {
    // Önce rol ve görünüm grubunu ayarla, sonra onayla
    await updateUserRole(id, role);
    await updateUserViewGroup(id, viewGroup);
    const updated = await approveUser(id);
    setUsers(prev => prev.map(u => u.id === id ? updated : u));
    showSaved('Kullanıcı onaylandı');
    const remaining = users.filter(u => !u.is_approved && u.id !== id);
    if (remaining.length === 0) setTab('all');
  }

  async function handleReject(id: number) {
    const updated = await rejectUser(id);
    setUsers(prev => prev.map(u => u.id === id ? updated : u));
    showSaved('Onay kaldırıldı');
  }

  async function handleDelete(id: number) {
    if (!confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return;
    await deleteUser(id);
    setUsers(prev => prev.filter(u => u.id !== id));
    showSaved('Kullanıcı silindi');
  }

  async function handleToggleAdmin(id: number, current: number) {
    const updated = await toggleAdmin(id, !current);
    setUsers(prev => prev.map(u => u.id === id ? updated : u));
    showSaved(!current ? 'Admin yetkisi verildi' : 'Admin yetkisi kaldırıldı');
  }

  async function handleRoleChange(id: number, role: UserRole) {
    const updated = await updateUserRole(id, role);
    setUsers(prev => prev.map(u => u.id === id ? updated : u));
    showSaved('Yetki güncellendi');
  }

  async function handleViewGroupChange(id: number, vg: number) {
    const updated = await updateUserViewGroup(id, vg);
    setUsers(prev => prev.map(u => u.id === id ? updated : u));
    showSaved('Görünüm güncellendi');
  }

  async function handleResetPassword(id: number, newPassword: string) {
    try {
      await adminResetPassword(id, newPassword);
      showSaved('Şifre sıfırlandı');
    } catch (err: any) {
      showSaved(err.response?.data?.error || 'Şifre sıfırlanamadı');
    }
  }

  async function handleResolveRequest(reqId: number, userId: number, newPassword: string) {
    try {
      await adminResetPassword(userId, newPassword);
      await resolveResetReq(reqId);
      setResetRequests(prev => prev.filter(r => r.id !== reqId));
      showSaved('Şifre sıfırlandı, talep kapatıldı');
      if (resetRequests.length <= 1) setTab('all');
    } catch (err: any) {
      showSaved(err.response?.data?.error || 'İşlem başarısız');
    }
  }

  async function handleDismissRequest(reqId: number) {
    await resolveResetReq(reqId);
    setResetRequests(prev => prev.filter(r => r.id !== reqId));
    showSaved('Talep kapatıldı');
    if (resetRequests.length <= 1) setTab('all');
  }

  const pendingCount = users.filter(u => !u.is_approved).length;
  const resetCount = resetRequests.length;

  // Tümü = onaylı kullanıcılar, admin en üstte
  // Onay Bekleyen = onaysız kullanıcılar
  const filtered = tab === 'pending'
    ? users.filter(u => !u.is_approved)
    : users
        .filter(u => !!u.is_approved)
        .sort((a, b) => {
          if (a.is_admin && !b.is_admin) return -1;
          if (!a.is_admin && b.is_admin) return 1;
          return 0;
        });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-200 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Kullanıcı Yönetimi</h2>
            <p className="text-xs text-gray-500 mt-0.5">{users.length} kullanıcı</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Kaydedildi bildirimi */}
            {saved && (
              <span className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2.5 py-1 rounded-lg animate-pulse">
                {saved}
              </span>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Tab'lar */}
        <div className="flex gap-1 px-5 sm:px-6 py-3 border-b border-gray-100 shrink-0">
          <button
            onClick={() => setTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === 'all' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            Tümü
          </button>
          <button
            onClick={() => setTab('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'pending' ? 'bg-amber-100 text-amber-700' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            Onay Bekleyen{pendingCount > 0 ? ` (${pendingCount})` : ''}
          </button>
          <button
            onClick={() => setTab('resets')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'resets' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            Şifre Talepleri{resetCount > 0 ? ` (${resetCount})` : ''}
          </button>
        </div>

        {/* Liste */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center h-32 text-gray-400 text-sm">Yükleniyor...</div>
          ) : tab === 'resets' ? (
            resetRequests.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-gray-400 text-sm">Şifre sıfırlama talebi yok.</div>
            ) : (
              <div className="space-y-3">
                {resetRequests.map(req => (
                  <ResetRequestCard key={req.id} request={req} onResolve={handleResolveRequest} onDismiss={handleDismissRequest} />
                ))}
              </div>
            )
          ) : filtered.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-400 text-sm">
              {tab === 'pending' ? 'Onay bekleyen kullanıcı yok.' : 'Kullanıcı bulunamadı.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(user => (
                <UserCard
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentUser?.id}
                  onApprove={(role, vg) => handleApprove(user.id, role, vg)}
                  onReject={() => handleReject(user.id)}
                  onDelete={() => handleDelete(user.id)}
                  onToggleAdmin={() => handleToggleAdmin(user.id, user.is_admin)}
                  onRoleChange={(role) => handleRoleChange(user.id, role)}
                  onViewGroupChange={(vg) => handleViewGroupChange(user.id, vg)}
                  onResetPassword={(pw) => handleResetPassword(user.id, pw)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function UserCard({
  user, isSelf, onApprove, onReject, onDelete, onToggleAdmin, onRoleChange, onViewGroupChange, onResetPassword,
}: {
  user: User;
  isSelf: boolean;
  onApprove: (role: UserRole, vg: number) => void;
  onReject: () => void;
  onDelete: () => void;
  onToggleAdmin: () => void;
  onRoleChange: (role: UserRole) => void;
  onViewGroupChange: (vg: number) => void;
  onResetPassword: (pw: string) => void;
}) {
  const initials = user.display_name.split(/\s+/).map(w => w.charAt(0).toUpperCase()).join('');
  const isAdmin = !!user.is_admin;
  const isLocal = user.auth_type === 'local';
  const [resetOpen, setResetOpen] = useState(false);
  const [newPw, setNewPw] = useState('');
  const isApproved = !!user.is_approved;

  // Onay bekleyen kullanıcılar için yerel state
  const [pendingRole, setPendingRole] = useState<UserRole>('viewer');
  const [pendingVg, setPendingVg] = useState(1);

  return (
    <div className={`rounded-xl border p-4 transition-colors ${
      !isApproved ? 'border-amber-200 bg-amber-50/40' : 'border-gray-200 bg-white'
    }`}>
      {/* Üst: Avatar + bilgi */}
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
          !isApproved ? 'bg-amber-200 text-amber-800'
            : isAdmin ? 'bg-purple-100 text-purple-700'
            : 'bg-blue-100 text-blue-700'
        }`}>
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-gray-900">{user.display_name}</span>
            {isAdmin && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-purple-100 text-purple-700">Admin</span>
            )}
            {!isApproved && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 text-amber-700">Onay Bekliyor</span>
            )}
            {isSelf && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-gray-100 text-gray-500">Siz</span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{user.username}</p>
          <div className="flex items-center gap-2 sm:gap-3 mt-0.5 text-xs text-gray-500 flex-wrap">
            {user.email ? <span className="truncate max-w-[200px]">{user.email}</span> : null}
            <span className="text-gray-300 hidden sm:inline">|</span>
            <span>{user.auth_type === 'ldap' ? 'Kurumsal' : 'Yerel'}</span>
          </div>
        </div>
      </div>

      {/* Onay bekleyen: yetki ve görünüm seçimi */}
      {!isApproved && (
        <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400 font-medium">Yetki:</span>
            <select
              value={pendingRole}
              onChange={e => setPendingRole(e.target.value as UserRole)}
              className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400"
            >
              <option value="viewer">Görüntüleyici</option>
              <option value="editor">Düzenleyici</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400 font-medium">Görünüm:</span>
            <select
              value={pendingVg}
              onChange={e => setPendingVg(Number(e.target.value))}
              className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400"
            >
              <option value={1}>Temel Takvim</option>
              <option value={2}>Temel + GM Haftalık</option>
            </select>
          </div>
        </div>
      )}

      {/* Onaylı + admin olmayan: yetki ve görünüm */}
      {isApproved && !isAdmin && (
        <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400 font-medium">Yetki:</span>
            <select
              value={user.role}
              onChange={e => onRoleChange(e.target.value as UserRole)}
              className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400"
            >
              <option value="viewer">Görüntüleyici</option>
              <option value="editor">Düzenleyici</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400 font-medium">Görünüm:</span>
            <select
              value={user.view_group}
              onChange={e => onViewGroupChange(Number(e.target.value))}
              className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400"
            >
              <option value={1}>Temel Takvim</option>
              <option value={2}>Temel + GM Haftalık</option>
            </select>
          </div>
        </div>
      )}

      {/* Admin için bilgi notu */}
      {isApproved && isAdmin && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-[11px] text-purple-600 font-medium">Tam yetki (düzenleme + tüm görünümler)</p>
        </div>
      )}

      {/* Aksiyonlar */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
        {!isApproved ? (
          <>
            <button onClick={() => onApprove(pendingRole, pendingVg)} className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors">
              Onayla
            </button>
            <button onClick={onDelete} className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors">
              Sil
            </button>
          </>
        ) : !isSelf ? (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onToggleAdmin}
              className={`py-1.5 px-3 text-xs font-medium rounded-lg transition-colors ${
                isAdmin
                  ? 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {isAdmin ? 'Admin Kaldır' : 'Admin Yap'}
            </button>
            {isLocal && (
              <button
                onClick={() => setResetOpen(p => !p)}
                className="py-1.5 px-3 text-xs font-medium rounded-lg bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 transition-colors"
              >
                Şifre Sıfırla
              </button>
            )}
            <button onClick={onReject} className="py-1.5 px-3 text-xs font-medium rounded-lg bg-white border border-amber-200 text-amber-700 hover:bg-amber-50 transition-colors">
              Onayı Kaldır
            </button>
            <button onClick={onDelete} className="py-1.5 px-3 text-xs font-medium rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors">
              Sil
            </button>
          </div>
        ) : null}
      </div>

      {/* Şifre sıfırlama alanı */}
      {resetOpen && (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
          <input
            type="text"
            value={newPw}
            onChange={e => setNewPw(e.target.value)}
            placeholder="Yeni geçici şifre"
            className="flex-1 text-xs border border-gray-200 rounded-md px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
          <button
            onClick={() => {
              if (newPw.length >= 8) {
                onResetPassword(newPw);
                setNewPw('');
                setResetOpen(false);
              }
            }}
            disabled={newPw.length < 8}
            className="py-1.5 px-3 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Kaydet
          </button>
          <button
            onClick={() => { setResetOpen(false); setNewPw(''); }}
            className="py-1.5 px-2 text-xs text-gray-400 hover:text-gray-600"
          >
            İptal
          </button>
        </div>
      )}
    </div>
  );
}

function ResetRequestCard({ request, onResolve, onDismiss }: {
  request: ResetRequest;
  onResolve: (reqId: number, userId: number, pw: string) => void;
  onDismiss: (reqId: number) => void;
}) {
  const [pw, setPw] = useState('');

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <span className="font-semibold text-sm text-gray-900">{request.display_name}</span>
          <p className="text-xs text-gray-400">{request.username}</p>
          <p className="text-[11px] text-gray-400 mt-0.5">{new Date(request.created_at).toLocaleString('tr-TR')}</p>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-blue-100 flex items-center gap-2">
        <input
          type="text"
          value={pw}
          onChange={e => setPw(e.target.value)}
          placeholder="Yeni geçici şifre"
          className="flex-1 text-xs border border-gray-200 rounded-md px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
        <button
          onClick={() => { if (pw.length >= 8) { onResolve(request.id, request.user_id, pw); setPw(''); } }}
          disabled={pw.length < 8}
          className="py-1.5 px-3 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Sıfırla
        </button>
        <button
          onClick={() => onDismiss(request.id)}
          className="py-1.5 px-2 text-xs text-gray-400 hover:text-gray-600"
        >
          Kapat
        </button>
      </div>
    </div>
  );
}
