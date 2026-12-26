'use client';

import { BRAND } from '@/lib/brand';
import { western } from '@/lib/arabic-numerals';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CircleHelp, Eye, Fingerprint } from 'lucide-react';
import { Mark } from '@/components/seal';

/* ─────────────────────────────────────────────────────────────────────────────
   الدخول والتسجيل — the KEWEX flow, in سند's identity.
   The sequence, the endpoints, the field rules and every error string are the
   ones the previous screen used (src/components/login-screen.tsx, kept in git at
   master). Only the surface is new. Nothing here talks to a new service: the
   code still goes out through /api/auth/otp/request, which is the app's own mail
   route.
   ───────────────────────────────────────────────────────────────────────────── */

type Role = 'student' | 'admin';
type Mode = 'new' | 'existing';
type Step = 'form' | 'code' | 'password' | 'forgot';

const WORDS = ['مساحتك الأكاديمية', 'مساحة موادك', 'مساحة اختباراتك'];

const titleInk = { color: '#FFFFFF' } as const;
const muted = { color: 'hsl(var(--muted-foreground))' } as const;
const faint = { color: 'rgba(255,255,255,.45)' } as const;

function Field({ id, label, value, onChange, placeholder, ltr, type = 'text', digits, reveal, action, autoComplete }: {
  id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  ltr?: boolean; type?: string; digits?: boolean; reveal?: boolean; action?: React.ReactNode; autoComplete?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="type-micro" style={muted}>{label}</label>
        {action}
      </div>
      <div className="relative mt-[var(--sp-2)]">
        <input
          id={id}
          type={type}
          value={value}
          // a code typed in Arabic-Indic digits is converted here, at the edge
          onChange={(e) => onChange(digits ? western(e.target.value).replace(/\D/g, '').slice(0, 6) : e.target.value)}
          placeholder={placeholder}
          dir={ltr ? 'ltr' : undefined}
          inputMode={digits ? 'numeric' : ltr && type === 'email' ? 'email' : undefined}
          autoComplete={autoComplete}
          className={digits ? 'type-title' : 'type-body'}
          style={{
            width: '100%', height: 'var(--field-h)', background: 'var(--field-ink)',
            border: '1px solid rgba(255,255,255,.10)', borderRadius: 'var(--r-tile)',
            paddingInline: digits ? 0 : 'var(--sp-4)',
            paddingInlineEnd: reveal ? 'var(--sp-8)' : undefined,
            textAlign: digits ? 'center' : ltr ? 'left' : 'right',
            color: '#FFFFFF',
            letterSpacing: digits ? '0.4em' : undefined,
            fontFamily: digits ? "'SanadFigures700', ui-sans-serif, system-ui, sans-serif" : undefined,
            outline: 'none',
          }}
        />
        {reveal && (
          <span className="absolute inset-y-0 grid place-items-center" aria-hidden style={{ insetInlineEnd: 'var(--sp-4)', color: 'rgba(255,255,255,.45)' }}>
            <Eye size={18} strokeWidth={1.9} />
          </span>
        )}
      </div>
    </div>
  );
}

function Primary({ children, busy, busyLabel, onClick, type = 'submit' }: {
  children: string; busy?: boolean; busyLabel?: string; onClick?: () => void; type?: 'submit' | 'button';
}) {
  return (
    <button type={type} onClick={onClick} disabled={busy}
      className="type-title flex w-full items-center justify-center rounded-[var(--r-pill)]"
      style={{ height: 'var(--btn-h)', background: 'hsl(var(--accent))', color: '#FFFFFF', gap: 'var(--sp-2)', opacity: busy ? 0.8 : 1 }}>
      {busy ? <><span className="sanad-spin" aria-hidden />{busyLabel ?? 'لحظة…'}</> : children}
    </button>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p role="alert" className="type-caption flex items-start"
      style={{ gap: 'var(--sp-2)', padding: 'var(--sp-3) var(--sp-4)', borderRadius: 'var(--r-tile)', background: 'rgba(240,72,79,.12)', border: '1px solid rgba(240,72,79,.34)', color: '#FF9A9D' }}>
      <span aria-hidden style={{ width: 'var(--sp-1)', alignSelf: 'stretch', background: 'var(--danger-ink)', borderRadius: 'var(--r-pill)' }} />
      {text}
    </p>
  );
}

export function SanadAuth() {
  const router = useRouter();
  const [role, setRole] = useState<Role>('student');
  const [mode, setMode] = useState<Mode>('new');
  const [step, setStep] = useState<Step>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPassword2, setNewPassword2] = useState('');
  const [remember, setRemember] = useState(true);
  const [bio, setBio] = useState(false);
  const [done, setDone] = useState(false);
  const [forgotId, setForgotId] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    const pkc = (window as unknown as { PublicKeyCredential?: { isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean> } }).PublicKeyCredential;
    if (!pkc?.isUserVerifyingPlatformAuthenticatorAvailable) return;
    pkc.isUserVerifyingPlatformAuthenticatorAvailable().then((ok) => setBio(!!ok)).catch(() => setBio(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/session', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d?.signedIn) router.replace(d.role === 'admin' ? '/admin' : '/home'); })
      .catch(() => null);
    return () => { cancelled = true; };
  }, [router]);

  const go = (target: string) => {
    setDone(true);
    window.setTimeout(() => { router.replace(target); router.refresh(); }, 620);
  };

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (fullName.trim().length < 3) return setError('اكتب اسمك بالكامل زي ما هو في الكلية.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('اكتب إيميل صحيح، زي name@gmail.com.');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: fullName }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data?.error ?? 'مقدرناش نبعت الكود. جرّب تاني.'); setBusy(false); return; }
      setOtp('');
      setStep('code');
    } catch {
      setError('مفيش اتصال بالسيرفر. لو الكود وصلك على الإيميل، اكتبه وجرّب تدخله.');
    }
    setBusy(false);
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (otp.length === 0) return setError('اكتب الست أرقام اللي في الرسالة الأول.');
    if (otp.length !== 6) return setError('الكود ٦ أرقام. اكتبهم كلهم.');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: otp, remember }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data?.error ?? 'الكود مش مظبوط. جرّب تاني.'); setBusy(false); return; }
      setBusy(false);
      if (data.hasPassword === false) { setStep('password'); return; }
      go(data.redirect ?? '/home');
    } catch {
      setError('مفيش اتصال بالسيرفر. الكود لسه صالح — جرّب تدخله تاني.');
      setBusy(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (newPassword.length < 8) return setError('كلمة المرور ٨ حروف أو أكتر.');
    if (newPassword !== newPassword2) return setError('الكلمتين مش زي بعض.');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/password/set', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data?.error ?? 'مقدرناش نحفظ كلمة المرور. جرّب تاني.'); setBusy(false); return; }
      go('/home');
    } catch {
      setError('مفيش اتصال بالسيرفر. جرّب تاني.');
      setBusy(false);
    }
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password, role, remember }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? 'تعذّر تسجيل الدخول. حاول مرة أخرى.');
        setBusy(false);
        return;
      }
      setBusy(false);
      go(data.redirect ?? '/home');
    } catch {
      setError('مفيش اتصال بالسيرفر. اتأكد من النت وجرّب تاني.');
      setBusy(false);
    }
  }

  async function passkey() {
    if (busy) return;
    setError(null);
    if (!phone.trim()) return setError('اكتب رقم الموبايل الأول، وبعدها ادخل بالبصمة.');
    setBusy(true);
    try {
      const optRes = await fetch('/api/passkeys/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'options', phone }),
      });
      const optData = await optRes.json().catch(() => ({}));
      if (!optRes.ok) { setError(optData?.error ?? 'مفيش بصمة مفعّلة على الرقم ده.'); setBusy(false); return; }
      const { startAuthentication } = await import('@simplewebauthn/browser');
      const response = await startAuthentication({ optionsJSON: optData });
      const res = await fetch('/api/passkeys/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, response }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data?.error ?? 'البصمة ما اتحققتش. جرّب تاني أو ادخل بكلمة المرور.'); setBusy(false); return; }
      setBusy(false);
      go(data.role === 'admin' ? '/admin' : '/home');
    } catch {
      setError('البصمة اتلغت أو الجهاز ماأكدهاش. جرّب تاني.');
      setBusy(false);
    }
  }

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const id = forgotId.trim();
    if (!id) return setError('اكتب الإيميل أو رقم الهاتف الأول.');
    setBusy(true);
    try {
      if (id.includes('@')) {
        const res = await fetch('/api/auth/otp/request', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: id }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { setError(data?.error ?? 'مقدرناش نبعت الكود. جرّب تاني.'); setBusy(false); return; }
        setEmail(id);
        setPhone(id);
      } else {
        await fetch('/api/auth/forgot', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: id }),
        }).catch(() => null);
      }
      setForgotSent(true);
    } catch {
      setError('مفيش اتصال بالسيرفر. جرّب تاني.');
    }
    setBusy(false);
  }

  const roles = [
    { key: 'student' as const, label: 'طالب', sub: 'حساب الطالب' },
    { key: 'admin' as const, label: 'الإدارة', sub: 'حساب الإدارة' },
  ];

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col"
        style={{ padding: 'var(--sp-4) var(--page-margin) var(--sp-4)' }}>

        <div className="flex items-center justify-between">
          <span className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
            <Mark size={28} />
            <span style={{ fontSize: 'var(--fs-title)', fontFamily: "'SanadDisplay', system-ui, sans-serif", fontWeight: 900, ...titleInk }}>{BRAND.name}</span>
          </span>
          <span className="grid place-items-center rounded-full" aria-hidden
            style={{ width: 'var(--q)', height: 'var(--q)', background: '#D8D8D8', color: '#161616' }}>
            <CircleHelp size={13} strokeWidth={2.8} />
          </span>
        </div>

        <div style={{ paddingBlock: 'var(--sp-5)' }}>
          <div className="sanad-card sanad-card-dark w-full"
            style={{ padding: 'var(--sp-4) var(--sp-5) var(--sp-5)', border: '1px solid rgba(255,255,255,.07)' }}>

            <span className="grid place-items-center" aria-hidden>
              <span className="sanad-object" style={{ width: 'var(--object)', height: 'var(--object)', ['--obj' as string]: 'url(/icons/graduation_cap.webp)' }} />
            </span>
            <h1 className="mt-[var(--sp-4)] grid text-center" style={{ fontSize: 'var(--fs-figure)', lineHeight: 1.35 }}>
              {WORDS.map((w) => (
                <span key={w} className="sanad-word" style={{ fontFamily: "'SanadDisplay', system-ui, sans-serif", fontWeight: 900, ...titleInk }}>{w}</span>
              ))}
            </h1>
            <p className="type-caption mt-[var(--sp-2)] text-center" style={muted}>
              تبدأ من هنا. سجّل الدخول لمتابعة موادك واختباراتك.
            </p>

            <div className="grid grid-cols-2" style={{ marginTop: 'var(--sp-4)', gap: 'var(--sp-2)' }}>
              {roles.map((c) => {
                const on = role === c.key;
                return (
                  <button key={c.key} type="button" onClick={() => { setRole(c.key); setError(null); setStep('form'); }}
                    className="flex flex-col items-start rounded-[var(--r-tile)]"
                    style={{
                      padding: 'var(--sp-3) var(--sp-4)', gap: 'var(--sp-1)',
                      background: on ? 'rgba(49,108,241,.16)' : 'rgba(255,255,255,.05)',
                      border: `1px solid ${on ? 'hsl(var(--accent))' : 'rgba(255,255,255,.08)'}`,
                    }}>
                    <span className="type-title" style={{ color: on ? '#FFFFFF' : 'rgba(255,255,255,.72)' }}>{c.label}</span>
                    <span className="type-micro" style={on ? { color: 'rgba(255,255,255,.62)' } : faint}>{c.sub}</span>
                  </button>
                );
              })}
            </div>

            {role === 'student' && step !== 'forgot' && step !== 'password' && (
              <div className="flex items-center rounded-[var(--r-pill)]" style={{ marginTop: 'var(--sp-4)', background: 'rgba(255,255,255,.06)', padding: 'var(--sp-1)', gap: 'var(--sp-1)' }}>
                {[{ k: 'new' as const, l: 'طالب جديد' }, { k: 'existing' as const, l: 'عندي حساب' }].map((t) => {
                  const on = mode === t.k;
                  return (
                    <button key={t.k} type="button" onClick={() => { setMode(t.k); setError(null); setStep('form'); }}
                      className="type-caption flex-1 rounded-[var(--r-pill)] text-center"
                      style={{
                        padding: 'var(--sp-2) 0', background: on ? 'hsl(var(--accent))' : 'transparent',
                        color: on ? '#FFFFFF' : 'hsl(var(--muted-foreground))',
                        fontWeight: on ? 700 : 400,
                        fontFamily: on ? "'SanadBold', 'SanadDisplay', system-ui, sans-serif" : undefined,
                      }}>
                      {t.l}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 'password' ? (
              <form onSubmit={savePassword} className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
                <div>
                  <p className="type-title" style={titleInk}>حدد كلمة مرور لحسابك</p>
                  <p className="type-micro mt-[var(--sp-1)]" style={{ ...faint, lineHeight: 1.6 }}>
                    دخلت بالكود. حدد كلمة مرور مرة واحدة، وبعدها تدخل بالإيميل وكلمة المرور على طول.
                  </p>
                </div>
                <Field id="np1" label="كلمة المرور الجديدة" value={newPassword} onChange={setNewPassword} placeholder="٨ حروف أو أكتر" ltr type="password" autoComplete="new-password" />
                <Field id="np2" label="أكد كلمة المرور" value={newPassword2} onChange={setNewPassword2} placeholder="اكتبها تاني" ltr type="password" autoComplete="new-password" />
                {error && <ErrorNote text={error} />}
                <Primary busy={busy} busyLabel="بنحفظ...">{done ? 'تم الحفظ' : 'احفظ كلمة المرور وادخل'}</Primary>
                <button type="button" onClick={() => go('/home')} className="type-micro block w-full text-center" style={faint}>
                  أأجلها دلوقتي
                </button>
              </form>
            ) : step === 'forgot' ? (
              <form onSubmit={sendReset} className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
                <Field id="reset" label="الإيميل أو رقم الهاتف" value={forgotId} onChange={setForgotId} placeholder="name@gmail.com أو 01xxxxxxxxx" />
                {forgotSent ? (
                  <p className="type-caption" style={{ padding: 'var(--sp-3) var(--sp-4)', borderRadius: 'var(--r-tile)', background: 'rgba(49,108,241,.12)', border: '1px solid rgba(49,108,241,.35)', color: '#C9D8FF', lineHeight: 1.6 }}>
                    {forgotId.includes('@')
                      ? `بعتنا كود على ${forgotId}. اكتبه في «عندي حساب» وادخل، وبعدها حدد كلمة مرور جديدة.`
                      : 'تم تسجيل الطلب. ستتواصل معك الإدارة على الرقم نفسه، وستُسلَّم لك كلمة مرور مؤقتة.'}
                  </p>
                ) : (
                  <p className="type-micro" style={{ ...faint, lineHeight: 1.6 }}>
                    لو الإيميل مسجل، بيوصلك كود عليه. ولو الرقم، الطلب بيوصل الإدارة وبنسلّمك كلمة مرور مؤقتة.
                  </p>
                )}
                {error && <ErrorNote text={error} />}
                <div className="flex items-center" style={{ gap: 'var(--sp-4)' }}>
                  <div className="flex-1"><Primary busy={busy} busyLabel="جارٍ الإرسال...">إرسال الطلب</Primary></div>
                  <button type="button" onClick={() => { setStep('form'); setMode('existing'); setForgotSent(false); setError(null); }}
                    className="type-caption shrink-0" style={muted}>رجوع</button>
                </div>
              </form>
            ) : mode === 'new' && role === 'student' ? (
              <form onSubmit={step === 'code' ? submitOtp : requestOtp} className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
                {step === 'form' ? (
                  <>
                    <Field id="fullName" label="الاسم بالكامل" value={fullName} onChange={setFullName} placeholder="زي ما هو في الكلية" autoComplete="name" />
                    <Field id="email" label="الإيميل" value={email} onChange={setEmail} placeholder="name@example.com" ltr type="email" autoComplete="email" />
                    <p className="type-micro" style={{ ...faint, lineHeight: 1.6 }}>
                      هنبعتلك كود على الإيميل. بعد أول دخول تحدد كلمة مرور، وتدخل بيها بعد كده.
                    </p>
                  </>
                ) : (
                  <>
                    <Field id="otp" label={`الكود اللي وصلك على ${email}`} value={otp} onChange={setOtp} placeholder="______" ltr digits autoComplete="one-time-code" />
                    <div className="flex items-center justify-between">
                      <button type="button" onClick={() => { setStep('form'); setOtp(''); setError(null); }} className="type-micro" style={faint}>غيّر الإيميل</button>
                      <button type="button" onClick={(e) => requestOtp(e as unknown as React.FormEvent)} className="type-micro" style={faint}>ابعت الكود تاني</button>
                    </div>
                  </>
                )}
                {error && <ErrorNote text={error} />}
                <Primary busy={busy} busyLabel={step === 'form' ? 'بنبعت الكود...' : 'بنراجع الكود...'}>
                  {done ? 'تم الدخول' : step === 'form' ? 'ابعتلي الكود' : 'دخول'}
                </Primary>
              </form>
            ) : (
              <form onSubmit={login} className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
                <Field id="phone" label="الإيميل أو رقم الهاتف" value={phone} onChange={setPhone} placeholder="name@gmail.com أو 01xxxxxxxxx" autoComplete="username" />
                <Field id="password" label="كلمة المرور" value={password} onChange={setPassword} type="password" ltr reveal autoComplete="current-password"
                  action={<button type="button" onClick={() => { setStep('forgot'); setForgotId(phone); setForgotSent(false); setError(null); }} className="type-micro" style={faint}>نسيت كلمة المرور؟</button>} />
                <label className="type-caption flex cursor-pointer select-none items-center" style={{ gap: 'var(--sp-3)', ...muted }}>
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                    style={{ width: 'var(--sp-5)', height: 'var(--sp-5)', accentColor: 'hsl(var(--accent))' }} />
                  تذكّرني على هذا الجهاز
                </label>
                {error && <ErrorNote text={error} />}
                <Primary busy={busy} busyLabel="جارٍ التحقق...">{done ? 'تم الدخول' : 'دخول'}</Primary>
                {bio && (
                  <>
                    <div className="flex items-center" style={{ gap: 'var(--sp-3)' }}>
                      <span style={{ height: 'var(--hairline)', flex: 1, background: 'rgba(255,255,255,.10)' }} aria-hidden />
                      <span className="type-micro" style={faint}>أو</span>
                      <span style={{ height: 'var(--hairline)', flex: 1, background: 'rgba(255,255,255,.10)' }} aria-hidden />
                    </div>
                    <button type="button" onClick={passkey} disabled={busy}
                      className="type-caption flex w-full items-center justify-center rounded-[var(--r-pill)]"
                      style={{ height: 'var(--btn-h)', gap: 'var(--sp-2)', border: '1px solid rgba(255,255,255,.16)', color: '#FFFFFF', fontWeight: 700 }}>
                      <Fingerprint size={20} strokeWidth={1.8} />
                      ادخل بالبصمة
                    </button>
                  </>
                )}
                <p className="type-micro text-center" style={{ ...faint, lineHeight: 1.6 }}>
                  الدخول محمي، والصلاحيات يُتحقق منها على السيرفر.
                </p>
              </form>
            )}
          </div>
        </div>

        <p className="type-micro text-center" style={{ ...muted, letterSpacing: '0.18em' }}>منصة {BRAND.name}</p>
      </main>
    </div>
  );
}
