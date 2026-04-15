import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { changePassword } from '@/api/auth';
import { useAuthStore } from '@/store/authStore';

const TURKISH_CHARS = /[çÇğĞıİöÖşŞüÜ]/;

function getChecks(pw: string) {
  return [
    { label: 'En az 8 karakter', ok: pw.length >= 8 },
    { label: 'En az 1 büyük harf (A-Z)', ok: /[A-Z]/.test(pw) },
    { label: 'En az 1 küçük harf (a-z)', ok: /[a-z]/.test(pw) },
    { label: 'En az 1 rakam (0-9)', ok: /[0-9]/.test(pw) },
    { label: 'Türkçe karakter içermemeli', ok: pw.length === 0 || !TURKISH_CHARS.test(pw) },
  ];
}

export default function ChangePasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { updateUser } = useAuthStore();
  const navigate = useNavigate();

  const checks = useMemo(() => getChecks(password), [password]);
  const allValid = checks.every(c => c.ok);
  const matching = password === confirm && confirm.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allValid || !matching) return;

    setError('');
    setLoading(true);
    try {
      const updated = await changePassword(password);
      updateUser(updated);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Şifre değiştirilemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sol panel */}
      <div
        className="relative lg:w-[52%] flex flex-col justify-between p-8 sm:p-12 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0c2d48 0%, #145374 40%, #1a7f5a 100%)' }}
      >
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full opacity-[0.07]" style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full opacity-[0.05]" style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />

        <div className="relative z-10 flex justify-center lg:justify-start">
          <img src="/COP31_logo.png" alt="COP31 Türkiye Antalya" className="h-16 sm:h-20 lg:h-28 w-auto mb-10 drop-shadow-lg" />
        </div>
        <div className="relative z-10 mb-8 lg:mb-0 text-center lg:text-left">
          <h1 className="text-white text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-tight tracking-tight">
            Diplomatik Etkinlik<br />Takvim Sistemi
          </h1>
        </div>
        <div className="relative z-10 hidden lg:block">
          <img src="/CSB_logo.png" alt="CSB" className="h-28 w-auto brightness-0 invert opacity-30" />
        </div>
      </div>

      {/* Sağ panel */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 px-6 py-10 sm:py-16 lg:py-0">
        <div className="w-full max-w-[400px]">
          <div className="mx-auto w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mb-6">
            <svg className="w-7 h-7 text-blue-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-slate-800 text-center mb-2">Şifre Değiştirme</h2>
          <p className="text-sm text-slate-500 text-center mb-6">
            Şifreniz yönetici tarafından sıfırlandı. Devam etmek için yeni bir şifre belirleyin.
          </p>

          {error && (
            <div className="mb-5 px-3.5 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[13px] font-medium text-slate-700 mb-1.5">Yeni Şifre</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 pr-10 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition"
                  required
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPassword(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    {showPassword
                      ? <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                      : <><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></>
                    }
                  </svg>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-slate-700 mb-1.5">Yeni Şifre (Tekrar)</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                className={`w-full px-3 py-2.5 border rounded-lg text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition ${
                  confirm.length > 0 && !matching ? 'border-red-300 focus:border-red-400' : 'border-slate-300 focus:border-blue-500'
                }`}
                required
              />
              {confirm.length > 0 && !matching && (
                <p className="text-[11px] text-red-500 mt-1">Şifreler eşleşmiyor</p>
              )}
            </div>

            {/* Kurallar */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
              {checks.map(c => (
                <div key={c.label} className="flex items-center gap-2 text-[12px]">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 transition-colors ${c.ok ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                    {c.ok ? (
                      <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    ) : (
                      <span className="w-1 h-1 rounded-full bg-white" />
                    )}
                  </span>
                  <span className={c.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'}>{c.label}</span>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading || !allValid || !matching}
              className="w-full py-2.5 bg-[#145374] text-white rounded-lg text-sm font-semibold hover:bg-[#0c2d48] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 shadow-sm"
            >
              {loading ? 'Kaydediliyor...' : 'Şifreyi Değiştir'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
