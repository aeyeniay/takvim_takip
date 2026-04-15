import { useAuthStore } from '@/store/authStore';
import { useNavigate } from 'react-router-dom';
import { getMe } from '@/api/auth';
import { useState } from 'react';

export default function PendingPage() {
  const { user, logout, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    try {
      const updated = await getMe();
      updateUser(updated);
      if (updated.is_approved) {
        navigate('/');
      }
    } catch {
      logout();
      navigate('/login');
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sol panel */}
      <div
        className="relative lg:w-[52%] flex flex-col justify-between p-8 sm:p-12 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #0c2d48 0%, #145374 40%, #1a7f5a 100%)',
        }}
      >
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full opacity-[0.07]" style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full opacity-[0.05]" style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />

        <div className="relative z-10 flex justify-center lg:justify-start">
          <img
            src="/COP31_logo.png"
            alt="COP31 Türkiye Antalya"
            className="h-16 sm:h-20 lg:h-28 w-auto mb-10 drop-shadow-lg"
          />
        </div>

        <div className="relative z-10 mb-8 lg:mb-0 text-center lg:text-left">
          <h1 className="text-white text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-tight tracking-tight">
            Diplomatik Etkinlik<br />Takvim Sistemi
          </h1>
        </div>

        <div className="relative z-10 hidden lg:block">
          <img src="/CSB_logo.png" alt="T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı" className="h-28 w-auto brightness-0 invert opacity-30" />
        </div>
      </div>

      {/* Sağ panel */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 px-6 py-10 sm:py-16 lg:py-0">
        <div className="w-full max-w-[400px] text-center">
          {/* Onay ikonu */}
          <div className="mx-auto w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-amber-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-slate-800 mb-2">Onay Bekleniyor</h2>
          <p className="text-sm text-slate-500 mb-8 leading-relaxed">
            Hesabınız oluşturuldu ancak henüz yönetici tarafından onaylanmadı.
            Onaylandıktan sonra sisteme erişebilirsiniz.<br />
            İletişim: <a href="mailto:ahmet.yeniay@cop31.tr" className="text-blue-600 hover:underline">ahmet.yeniay@cop31.tr</a>
          </p>

          {user && (
            <div className="text-left bg-white border border-slate-200 rounded-xl p-4 mb-8 space-y-2">
              <InfoRow label="Kullanıcı" value={user.username} />
              <InfoRow label="Ad Soyad" value={user.display_name} />
              <InfoRow label="Hesap Türü" value={user.auth_type === 'ldap' ? 'Kurumsal (LDAP)' : 'Yerel'} />
              {user.email && <InfoRow label="E-posta" value={user.email} />}
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleCheck}
              disabled={checking}
              className="w-full py-2.5 bg-[#145374] text-white rounded-lg text-sm font-semibold hover:bg-[#0c2d48] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 shadow-sm"
            >
              {checking ? (
                <span className="inline-flex items-center gap-2">
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Kontrol ediliyor...
                </span>
              ) : 'Onay Durumunu Kontrol Et'}
            </button>
            <button
              onClick={handleLogout}
              className="w-full py-2.5 bg-white text-slate-600 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 active:scale-[0.98] transition-all duration-150"
            >
              Çıkış Yap
            </button>
          </div>

          <div className="mt-8">
            <div className="lg:hidden flex justify-center mb-3">
              <img src="/CSB_logo.png" alt="T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı" className="h-14 w-auto opacity-40" />
            </div>
            <p className="text-[11px] text-slate-400 text-center">
              COP31 Başkanlık Ofisi &middot; Takvim Takip v1.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center text-sm">
      <span className="text-slate-400 w-24 shrink-0">{label}</span>
      <span className="text-slate-700 font-medium">{value}</span>
    </div>
  );
}
