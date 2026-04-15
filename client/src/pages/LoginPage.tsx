import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, register, forgotPassword } from '@/api/auth';
import { useAuthStore } from '@/store/authStore';

type Tab = 'ldap' | 'local' | 'register';

const TURKISH_CHARS = /[çÇğĞıİöÖşŞüÜ]/;

function getPasswordChecks(pw: string) {
  return [
    { label: 'En az 8 karakter', ok: pw.length >= 8 },
    { label: 'En az 1 büyük harf (A-Z)', ok: /[A-Z]/.test(pw) },
    { label: 'En az 1 küçük harf (a-z)', ok: /[a-z]/.test(pw) },
    { label: 'En az 1 rakam (0-9)', ok: /[0-9]/.test(pw) },
    { label: 'Türkçe karakter içermemeli', ok: pw.length === 0 || !TURKISH_CHARS.test(pw) },
  ];
}

function getUsernameChecks(u: string) {
  return [
    { label: 'En fazla 20 karakter', ok: u.length > 0 && u.length <= 20 },
    { label: 'Türkçe karakter içermemeli', ok: u.length === 0 || !TURKISH_CHARS.test(u) },
  ];
}

export default function LoginPage() {
  const [tab, setTab] = useState<Tab>('ldap');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const setAuth = useAuthStore(s => s.setAuth);
  const navigate = useNavigate();

  const passwordChecks = useMemo(() => getPasswordChecks(password), [password]);
  const usernameChecks = useMemo(() => getUsernameChecks(username), [username]);
  const allPasswordValid = passwordChecks.every(c => c.ok);
  const allUsernameValid = usernameChecks.every(c => c.ok);

  // Kayıt formunda herhangi bir alana yazılmışsa kuralları göster
  const showRules = tab === 'register' && (username.length > 0 || password.length > 0 || displayName.length > 0);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login({
        username,
        password,
        type: tab as 'ldap' | 'local',
      });
      setAuth(result.user, result.token);

      if (!result.user.is_approved) {
        navigate('/pending');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Giriş başarısız.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!allUsernameValid) {
      setError('Kullanıcı adı koşulları sağlanmıyor.');
      return;
    }
    if (!allPasswordValid) {
      setError('Şifre koşulları sağlanmıyor.');
      return;
    }

    setLoading(true);

    try {
      const result = await register({
        username,
        password,
        display_name: displayName,
        email: email || undefined,
      });
      setSuccess(result.message);
      setTab('local');
      setPassword('');
      setDisplayName('');
      setEmail('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Kayıt başarısız.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sol panel — branding */}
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

      {/* Sag panel — form */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 px-6 py-10 sm:py-16 lg:py-0">
        <div className={`w-full transition-all duration-300 ${showRules ? 'max-w-[720px]' : 'max-w-[400px]'}`}>

          {/* Tab secici */}
          <div className={`flex rounded-xl bg-slate-200/70 p-1 mb-8 ${showRules ? 'max-w-[400px]' : ''}`}>
            {([
              { key: 'ldap' as Tab, label: 'Kurumsal' },
              { key: 'local' as Tab, label: 'Yerel' },
              { key: 'register' as Tab, label: 'Kayıt Ol' },
            ]).map(t => (
              <button
                key={t.key}
                onClick={() => { setTab(t.key); setError(''); setSuccess(''); }}
                className={`
                  flex-1 py-2.5 text-[13px] font-semibold rounded-lg transition-all duration-200
                  ${tab === t.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'}
                `}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Bilgi notu */}
          {tab === 'ldap' && (
            <div className="flex items-start gap-2.5 mb-6 px-3.5 py-3 bg-blue-50/80 border border-blue-100 rounded-lg">
              <svg className="w-4 h-4 mt-0.5 text-blue-500 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
              <p className="text-xs text-blue-700 leading-relaxed">
                Bakanlık LDAP kullanıcı adınız (örn. ad.soyad) ve ağ şifrenizle giriş yapın.
              </p>
            </div>
          )}
          {tab === 'register' && !showRules && (
            <div className="flex items-start gap-2.5 mb-6 px-3.5 py-3 bg-amber-50/80 border border-amber-100 rounded-lg">
              <svg className="w-4 h-4 mt-0.5 text-amber-500 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
              <p className="text-xs text-amber-700 leading-relaxed">
                Kurum dışı kullanıcılar için yerel hesap. Admin onayından sonra aktif olur.
                İletişim: <a href="mailto:ahmet.yeniay@cop31.tr" className="text-amber-800 underline">ahmet.yeniay@cop31.tr</a>
              </p>
            </div>
          )}

          {/* Hata / Basari */}
          {error && (
            <div className={`mb-5 flex items-start gap-2.5 px-3.5 py-3 bg-red-50 border border-red-200 rounded-lg ${showRules ? 'max-w-[400px]' : ''}`}>
              <svg className="w-4 h-4 mt-0.5 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}
          {success && (
            <div className={`mb-5 flex items-start gap-2.5 px-3.5 py-3 bg-emerald-50 border border-emerald-200 rounded-lg ${showRules ? 'max-w-[400px]' : ''}`}>
              <svg className="w-4 h-4 mt-0.5 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              <p className="text-sm text-emerald-700">{success}</p>
            </div>
          )}

          {/* Formlar */}
          {tab !== 'register' ? (
            <>
            <form onSubmit={handleLogin} className="space-y-5">
              <InputField
                label="Kullanıcı Adı"
                value={username}
                onChange={setUsername}
                autoFocus
                icon={<UserIcon />}
              />

              <PasswordField
                value={password}
                onChange={setPassword}
                showPassword={showPassword}
                onToggle={() => setShowPassword(p => !p)}
              />

              <SubmitButton loading={loading} color="primary">
                {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
              </SubmitButton>

              {tab === 'local' && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => { setForgotOpen(true); setForgotSent(false); setForgotUsername(''); }}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Şifremi unuttum
                  </button>
                </div>
              )}
            </form>

            {/* Şifremi unuttum modal */}
            {forgotOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={() => setForgotOpen(false)}>
                <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
                  {!forgotSent ? (
                    <>
                      <h3 className="text-base font-bold text-slate-800 mb-2">Şifre Sıfırlama Talebi</h3>
                      <p className="text-xs text-slate-500 mb-4">Kullanıcı adınızı girin, yöneticiye bildirim gönderilecek.</p>
                      <input
                        type="text"
                        value={forgotUsername}
                        onChange={e => setForgotUsername(e.target.value)}
                        placeholder="Kullanıcı adı"
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
                        autoFocus
                      />
                      <button
                        onClick={async () => {
                          if (!forgotUsername.trim()) return;
                          await forgotPassword(forgotUsername.trim());
                          setForgotSent(true);
                        }}
                        disabled={!forgotUsername.trim()}
                        className="w-full py-2.5 bg-[#145374] text-white rounded-lg text-sm font-semibold hover:bg-[#0c2d48] disabled:opacity-50 transition-colors"
                      >
                        Talep Gönder
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-center mb-4">
                        <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                          <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                          </svg>
                        </div>
                      </div>
                      <h3 className="text-base font-bold text-slate-800 text-center mb-2">Talep Gönderildi</h3>
                      <p className="text-xs text-slate-500 text-center mb-2">
                        Şifre sıfırlama talebiniz yöneticiye iletildi.
                      </p>
                      <p className="text-xs text-slate-500 text-center mb-4">
                        İletişim: <a href="mailto:ahmet.yeniay@cop31.tr" className="text-blue-600 hover:underline">ahmet.yeniay@cop31.tr</a>
                      </p>
                      <button
                        onClick={() => setForgotOpen(false)}
                        className="w-full py-2.5 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors"
                      >
                        Kapat
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
            </>
          ) : (
            <div className={`flex gap-8 ${showRules ? 'flex-col sm:flex-row' : 'flex-col'}`}>
              {/* Form */}
              <form onSubmit={handleRegister} className="space-y-5 flex-1 min-w-0 max-w-[400px]">
                <InputField
                  label="Kullanıcı Adı"
                  value={username}
                  onChange={v => { if (v.length <= 20) setUsername(v); }}
                  autoFocus
                  icon={<UserIcon />}
                  counter={tab === 'register' ? `${username.length}/20` : undefined}
                />
                <InputField
                  label="Ad Soyad"
                  value={displayName}
                  onChange={setDisplayName}
                  icon={<BadgeIcon />}
                />
                <InputField
                  label="E-posta"
                  value={email}
                  onChange={setEmail}
                  type="email"
                  icon={<MailIcon />}
                />

                <PasswordField
                  value={password}
                  onChange={setPassword}
                  showPassword={showPassword}
                  onToggle={() => setShowPassword(p => !p)}
                />

                <SubmitButton loading={loading} color="green" disabled={!allPasswordValid || !allUsernameValid}>
                  {loading ? 'Kayıt yapılıyor...' : 'Hesap Oluştur'}
                </SubmitButton>
              </form>

              {/* Kural paneli */}
              {showRules && (
                <div className="w-full sm:w-[260px] shrink-0 space-y-4 animate-in">
                  <RuleGroup title="Kullanıcı Adı Kuralları" checks={usernameChecks} />
                  <RuleGroup title="Şifre Kuralları" checks={passwordChecks} />
                </div>
              )}
            </div>
          )}

          {/* Alt bilgi */}
          <div className={`mt-8 ${showRules ? 'max-w-[400px]' : ''}`}>
            {/* Mobilde CSB logosu */}
            <div className="lg:hidden flex justify-center mb-3">
              <img src="/CSB_logo.png" alt="T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı" className="h-14 w-auto opacity-40" />
            </div>
            <p className="text-center text-[11px] text-slate-400">
              COP31 Başkanlık Ofisi &middot; Takvim Takip v1.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Alt bileşenler                                                       */
/* ------------------------------------------------------------------ */

function RuleGroup({ title, checks }: { title: string; checks: { label: string; ok: boolean }[] }) {
  const allOk = checks.every(c => c.ok);
  return (
    <div className={`rounded-xl border p-4 transition-colors duration-300 ${allOk ? 'bg-emerald-50/60 border-emerald-200' : 'bg-white border-slate-200'}`}>
      <h4 className={`text-xs font-semibold mb-3 flex items-center gap-1.5 transition-colors duration-300 ${allOk ? 'text-emerald-700' : 'text-slate-500'}`}>
        {allOk ? (
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
        ) : (
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
        )}
        {title}
      </h4>
      <ul className="space-y-2">
        {checks.map(c => (
          <li key={c.label} className="flex items-center gap-2 text-[12px] leading-tight">
            <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${c.ok ? 'bg-emerald-500' : 'bg-slate-300'}`}>
              {c.ok ? (
                <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </span>
            <span className={`transition-colors duration-300 ${c.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
              {c.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = true,
  autoFocus,
  icon,
  counter,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  autoFocus?: boolean;
  icon?: React.ReactNode;
  counter?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-[13px] font-medium text-slate-700">{label}</label>
        {counter && <span className="text-[11px] text-slate-400 tabular-nums">{counter}</span>}
      </div>
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        )}
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          className={`w-full ${icon ? 'pl-10' : 'pl-3'} pr-3 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition`}
        />
      </div>
    </div>
  );
}

function PasswordField({
  value,
  onChange,
  showPassword,
  onToggle,
}: {
  value: string;
  onChange: (v: string) => void;
  showPassword: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <label className="block text-[13px] font-medium text-slate-700 mb-1.5">Şifre</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          <LockIcon />
        </span>
        <input
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full pl-10 pr-10 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition"
          required
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        >
          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </div>
  );
}

function SubmitButton({ loading, color, disabled, children }: {
  loading: boolean;
  color: 'primary' | 'green';
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const bg = color === 'green'
    ? 'bg-emerald-600 hover:bg-emerald-700'
    : 'bg-[#145374] hover:bg-[#0c2d48]';

  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className={`w-full py-2.5 text-white rounded-lg text-sm font-semibold active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 shadow-sm ${bg}`}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          {children}
        </span>
      ) : children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* SVG ikonları                                                          */
/* ------------------------------------------------------------------ */

function UserIcon() {
  return (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
    </svg>
  );
}

function BadgeIcon() {
  return (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Zm6-10.125a1.875 1.875 0 1 1-3.75 0 1.875 1.875 0 0 1 3.75 0Zm1.294 6.336a6.721 6.721 0 0 1-3.17.789 6.721 6.721 0 0 1-3.168-.789 3.376 3.376 0 0 1 6.338 0Z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  );
}
