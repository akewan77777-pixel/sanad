'use client';

import { BRAND } from '@/lib/brand';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { m } from './motion-lite';
import { Lockup } from './brand';
import { ThemeToggle } from './theme-toggle';
import { LiquidBackground } from './login/liquid-background';
import { IceField } from './login/ice-field';
import { play } from '../lib/sound/soundSettings';
import { FlipWords } from './text/flip-words';

type Role = 'student' | 'admin';

const spring = { type: 'spring' as const, stiffness: 320, damping: 26, mass: 0.8 };

const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: spring },
};

export function LoginScreen() {
  const router = useRouter();

  useEffect(() => {
    const pkc = (window as any).PublicKeyCredential;
    if (!pkc || typeof pkc.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') return;
    pkc
      .isUserVerifyingPlatformAuthenticatorAvailable()
      .then((ok: boolean) => setBio(!!ok))
      .catch(() => setBio(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/session', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.signedIn) router.replace(data.role === 'admin' ? '/admin' : '/home');
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [router]);

  const [role, setRole] = useState<Role>('student');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  // the button only exists where the device really has a biometric or screen lock
  const [bio, setBio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<'idle' | 'done'>('idle');
  const [frozen, setFrozen] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotState, setForgotState] = useState<'idle' | 'sending' | 'done'>('idle');
  // «عندي حساب» keeps today's phone + password form; «طالب جديد» signs up by email with a code.
  const [mode, setMode] = useState<'existing' | 'new'>('new');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpStage, setOtpStage] = useState<'form' | 'code'>('form');
  const [otpBusy, setOtpBusy] = useState(false);
  // an email account with no password yet: after the code, ask for one
  const [pwStage, setPwStage] = useState<'off' | 'set'>('off');
  const [newPassword, setNewPassword] = useState('');
  const [newPassword2, setNewPassword2] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  // set when the typed email has no password: offer the code route instead of blaming the password
  const [codeSignIn, setCodeSignIn] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password, role, remember }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? 'تعذّر تسجيل الدخول. حاول مرة أخرى.');
        setCodeSignIn(data?.code === 'use_otp');
        setFrozen(true);
        play('freeze');
        setBusy(false);
        return;
      }
      const target = data.redirect ?? '/home';
      setFrozen(false);
      setStage('done');
      setBusy(false);
      // brief "تم الدخول" on the button, then straight to the app
      window.setTimeout(() => {
        router.replace(target);
        router.refresh();
      }, 620);
    } catch {
      setError('مفيش اتصال بالسيرفر. اتأكد من النت وجرّب تاني.');
      setBusy(false);
    }
  }

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otpBusy || busy) return;
    setError(null);
    if (fullName.trim().length < 3) {
      setError('اكتب اسمك بالكامل زي ما هو في الكلية.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('اكتب إيميل صحيح، زي name@gmail.com.');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: fullName }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? 'مقدرناش نبعت الكود. جرّب تاني.');
        setOtpBusy(false);
        return;
      }
      setOtp('');
      setOtpStage('code');
      play('click');
    } catch {
      setError('مفيش اتصال بالسيرفر. لو الكود وصلك على الإيميل، اكتبه وجرّب تدخله.');
    }
    setOtpBusy(false);
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otpBusy || busy) return;
    setError(null);
    const digits = otp.replace(/\D/g, '');
    if (digits.length === 0) {
      setError('اكتب الست أرقام اللي في الرسالة الأول.');
      return;
    }
    if (digits.length !== 6) {
      setError('الكود ٦ أرقام. اكتبهم كلهم.');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: otp, remember }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? 'الكود مش مظبوط. جرّب تاني.');
        setFrozen(true);
        play('freeze');
        setOtpBusy(false);
        return;
      }
      const target = data.redirect ?? '/home';
      setFrozen(false);
      setOtpBusy(false);
      // email accounts have no password on the first sign-in: set one now so the
      // next login is email + password instead of a code every time
      if (data.hasPassword === false) {
        setPwStage('set');
        play('click');
        return;
      }
      setStage('done');
      window.setTimeout(() => {
        router.replace(target);
        router.refresh();
      }, 620);
    } catch {
      setError('مفيش اتصال بالسيرفر. الكود لسه صالح — جرّب تدخله تاني.');
      setOtpBusy(false);
    }
  }

  async function passkeySignIn() {
    if (passkeyBusy || busy) return;
    setError(null);
    if (!phone.trim()) {
      setError('اكتب رقم الموبايل الأول، وبعدها ادخل بالبصمة.');
      return;
    }
    setPasskeyBusy(true);
    try {
      const optRes = await fetch('/api/passkeys/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'options', phone }),
      });
      const optData = await optRes.json().catch(() => ({}));
      if (!optRes.ok) {
        setError(optData?.error ?? 'مفيش بصمة مفعّلة على الرقم ده.');
        play('passkeyFail');
        return;
      }
      // Loaded on tap: the WebAuthn bundle is only needed by people who use a passkey,
      // and it used to sit in the first paint of the login screen.
      const { startAuthentication } = await import('@simplewebauthn/browser');
      const response = await startAuthentication({ optionsJSON: optData });
      const res = await fetch('/api/passkeys/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, response }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? 'البصمة ما اتحققتش. جرّب تاني أو ادخل بكلمة المرور.');
        play('passkeyFail');
        return;
      }
      play('passkeyOk');
      setStage('done');
      window.setTimeout(() => {
        router.replace(data.role === 'admin' ? '/admin' : '/home');
        router.refresh();
      }, 480);
    } catch {
      setError('البصمة اتلغت أو الجهاز ماأكدهاش. جرّب تاني.');
      play('passkeyFail');
    } finally {
      setPasskeyBusy(false);
    }
  }

  async function codeSignInForEmail(e?: React.FormEvent) {
    e?.preventDefault();
    if (otpBusy || busy) return;
    setError(null);
    const addr = phone.trim() || email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) {
      setError('اكتب إيميل صحيح، زي name@gmail.com.');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: addr }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? 'مقدرناش نبعت الكود. جرّب تاني.');
        setOtpBusy(false);
        return;
      }
      setEmail(addr);
      setPhone(addr);
      setMode('new');
      setOtp('');
      setOtpStage('code');
      setCodeSignIn(false);
      play('click');
    } catch {
      setError('مفيش اتصال بالسيرفر. جرّب تاني.');
    }
    setOtpBusy(false);
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pwBusy) return;
    setError(null);
    if (newPassword.length < 8) {
      setError('كلمة المرور ٨ حروف أو أكتر.');
      return;
    }
    if (newPassword !== newPassword2) {
      setError('الكلمتين مش زي بعض.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch('/api/auth/password/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? 'مقدرناش نحفظ كلمة المرور. جرّب تاني.');
        setPwBusy(false);
        return;
      }
      setStage('done');
      setPwBusy(false);
      window.setTimeout(() => {
        router.replace('/home');
        router.refresh();
      }, 700);
    } catch {
      setError('مفيش اتصال بالسيرفر. جرّب تاني.');
      setPwBusy(false);
    }
  }

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    setForgotState('sending');
    const id = forgotPhone.trim();
    if (id.includes('@')) {
      // email account: a code on the email is the reset, then set a new password
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: id }),
      }).catch(() => null);
      const data = await res?.json().catch(() => ({}));
      if (!res || !res.ok) {
        setError(data?.error ?? 'مقدرناش نبعت الكود. جرّب تاني.');
        setForgotState('idle');
        return;
      }
      setEmail(id);
      setPhone(id);
      setForgotState('done');
      return;
    }
    await fetch('/api/auth/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: id }),
    }).catch(() => null);
    setForgotState('done');
  }

  return (
    <main className="relative min-h-[100svh] overflow-hidden text-white">
      <LiquidBackground />

      <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-[520px] flex-col px-5 py-6 sm:px-6">
        <m.div
          className="flex items-center justify-between gap-3"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <Lockup size="sm" />
          <ThemeToggle />
        </m.div>

        <div className="flex flex-1 items-center py-6">
          <m.div
            className="lg-card relative w-full overflow-hidden rounded-[30px] p-5 sm:p-7"
            initial={{ opacity: 0, y: 26, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 210, damping: 24, mass: 1, delay: 0.05 }}
          >
            <m.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}>
              {/* brand badge */}
              <m.div variants={item} className="flex flex-col items-center text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_0_28px_-10px_rgba(17,184,232,0.9)]">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 8.5L12 4l10 4.5-10 4.5L2 8.5z" />
                    <path d="M6 10.8V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.2" />
                  </svg>
                </span>
                <h1 className="mt-4 font-display text-[1.6rem] font-semibold leading-[1.35] tracking-[-0.01em] sm:text-[1.8rem]">
                  <FlipWords
                    words={['مساحتك الأكاديمية', 'مساحة موادك', 'مساحة اختباراتك']}
                    duration={3600}
                    stagger={90}
                  />
                </h1>
                <p className="lg-muted mt-1.5 text-[12.5px] leading-6">
                  تبدأ من هنا. سجّل الدخول لمتابعة موادك واختباراتك.
                </p>
              </m.div>

              {/* role */}
              <m.div variants={item} className="mt-5 grid grid-cols-2 gap-2.5">
                {(
                  [
                    { key: 'student', label: 'طالب', sub: 'حساب الطالب' },
                    { key: 'admin', label: 'الإدارة', sub: 'حساب الإدارة' },
                  ] as const
                ).map((opt) => {
                  const active = role === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setRole(opt.key);
                        setError(null);
                      }}
                      className="lg-chip flex flex-col items-start gap-0.5 rounded-2xl px-3.5 py-2.5 text-right transition-all duration-300"
                    >
                      <span className="text-[13.5px] font-medium">{opt.label}</span>
                      <span className="lg-faint text-[10px] tracking-[0.12em]">{opt.sub}</span>
                    </button>
                  );
                })}
              </m.div>

              {role === 'student' && !forgot ? (
                <m.div
                  variants={item}
                  className="mt-4 flex items-center justify-center gap-1 rounded-full p-1"
                  style={{ background: 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.55)' }}
                >
                  {(
                    [
                      { key: 'new', label: 'طالب جديد' },
                      { key: 'existing', label: 'عندي حساب' },
                    ] as const
                  ).map((opt) => {
                    const active = mode === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setMode(opt.key);
                          setError(null);
                          setOtpStage('form');
                        }}
                        className={`flex-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all duration-300 ${
                          active ? 'text-white shadow-[0_6px_18px_-8px_rgba(0,0,0,0.55)]' : 'lg-muted'
                        }`}
                        style={active ? { background: 'linear-gradient(135deg,#5b8def,#8f6bff)' } : undefined}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </m.div>
              ) : null}

              {pwStage === 'set' ? (
                <m.form variants={item} onSubmit={savePassword} className="mt-5 space-y-3.5">
                  <div className="space-y-1">
                    <p className="text-[14px] font-semibold text-white">حدد كلمة مرور لحسابك</p>
                    <p className="lg-muted text-[11.5px] leading-6">
                      دخلت بالكود. حدد كلمة مرور مرة واحدة، وبعدها تدخل بالإيميل وكلمة المرور على طول.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="newPassword" className="lg-muted text-[12.5px]">
                      كلمة المرور الجديدة
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      autoComplete="new-password"
                      dir="ltr"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="٨ حروف أو أكتر"
                      required
                      className="lg-input h-12 w-full rounded-2xl px-3 text-[15px] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="newPassword2" className="lg-muted text-[12.5px]">
                      أكد كلمة المرور
                    </label>
                    <input
                      id="newPassword2"
                      type="password"
                      autoComplete="new-password"
                      dir="ltr"
                      value={newPassword2}
                      onChange={(e) => setNewPassword2(e.target.value)}
                      placeholder="اكتبها تاني"
                      required
                      className="lg-input h-12 w-full rounded-2xl px-3 text-[15px] focus:outline-none"
                    />
                  </div>
                  {error ? (
                    <p role="alert" className="lg-error rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-6">
                      {error}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={pwBusy}
                    className="lg-btn flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14.5px] font-semibold text-white disabled:opacity-75"
                  >
                    {pwBusy ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    ) : stage === 'done' ? (
                      'تم الحفظ'
                    ) : (
                      'احفظ كلمة المرور وادخل'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPwStage('off');
                      router.replace('/home');
                      router.refresh();
                    }}
                    className="lg-faint w-full text-center text-[11.5px]"
                  >
                    أأجلها دلوقتي
                  </button>
                </m.form>
              ) : forgot ? (
                <m.form variants={item} onSubmit={sendReset} className="mt-5 space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="reset-phone" className="lg-muted text-[12.5px]">
                      الإيميل أو رقم الهاتف
                    </label>
                    <input
                      id="reset-phone"
                      inputMode="tel"
                      value={forgotPhone}
                      onChange={(e) => setForgotPhone(e.target.value)}
                      placeholder="name@gmail.com أو 01xxxxxxxxx"
                      required
                      className="lg-input num h-11 w-full rounded-2xl px-3 text-[14px] focus:outline-none"
                    />
                  </div>
                  {forgotState === 'done' ? (
                    forgotPhone.includes('@') ? (
                      <div className="space-y-2">
                        <p className="lg-chip rounded-2xl px-3.5 py-2.5 text-[12px] leading-6">
                          بعتنا كود على {forgotPhone}. اكتبه في تاب «عندي حساب» وادخل، وبعدها حدد كلمة مرور جديدة.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setForgot(false);
                            setForgotState('idle');
                            setMode('new');
                            setOtpStage('code');
                            setOtp('');
                          }}
                          className="lg-btn h-11 rounded-2xl px-5 text-[13.5px] font-semibold text-white"
                        >
                          اكتب الكود
                        </button>
                      </div>
                    ) : (
                      <p className="lg-chip rounded-2xl px-3.5 py-2.5 text-[12px] leading-6">
                        تم تسجيل الطلب. ستتواصل معك الإدارة على الرقم نفسه، وستُسلَّم لك كلمة مرور مؤقتة.
                      </p>
                    )
                  ) : null}
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={forgotState === 'sending'}
                      className="lg-btn h-11 rounded-2xl px-5 text-[13.5px] font-semibold text-white disabled:opacity-70"
                    >
                      {forgotState === 'sending' ? 'جارٍ الإرسال...' : 'إرسال الطلب'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForgot(false);
                        setForgotState('idle');
                      }}
                      className="lg-muted text-[12.5px] transition-colors hover:opacity-100"
                    >
                      رجوع
                    </button>
                  </div>
                </m.form>
              ) : role === 'student' && mode === 'new' ? (
                <m.form
                  onSubmit={otpStage === 'form' ? requestOtp : submitOtp}
                  className="mt-4 space-y-3.5"
                  initial="hidden"
                  animate="show"
                  variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }}
                >
                  {otpStage === 'form' ? (
                    <>
                      <m.div variants={item} className="space-y-1.5">
                        <label htmlFor="fullName" className="lg-muted text-[12.5px]">
                          الاسم بالكامل
                        </label>
                        <input
                          id="fullName"
                          name="name"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="زي ما هو في الكلية"
                          required
                          className="lg-input h-12 w-full rounded-2xl px-3 text-[15px] focus:outline-none"
                        />
                      </m.div>
                      <m.div variants={item} className="space-y-1.5">
                        <label htmlFor="email" className="lg-muted text-[12.5px]">
                          الإيميل
                        </label>
                        <input
                          id="email"
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          dir="ltr"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          required
                          className="lg-input h-12 w-full rounded-2xl px-3 text-[15px] focus:outline-none"
                        />
                      </m.div>
                      <p className="lg-faint text-[11.5px] leading-6">
                        هنبعتلك كود على الإيميل. بعد أول دخول تحدد كلمة مرور، وتدخل بيها بعد كده.
                      </p>
                    </>
                  ) : (
                    <>
                      <m.div variants={item} className="space-y-1.5">
                        <label htmlFor="otp" className="lg-muted text-[12.5px]">
                          الكود اللي وصلك على {email}
                        </label>
                        <input
                          id="otp"
                          name="otp"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          dir="ltr"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="______"
                          required
                          className="lg-input num h-14 w-full rounded-2xl px-3 text-center text-[24px] tracking-[0.5em] focus:outline-none"
                        />
                      </m.div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setOtpStage('form');
                            setOtp('');
                            setError(null);
                          }}
                          className="lg-faint text-[11.5px]"
                        >
                          غيّر الإيميل
                        </button>
                        <button
                          type="button"
                          disabled={otpBusy}
                          onClick={(e) => requestOtp(e as unknown as React.FormEvent)}
                          className="lg-faint text-[11.5px] disabled:opacity-50"
                        >
                          ابعت الكود تاني
                        </button>
                      </div>
                    </>
                  )}

                  {error ? (
                    <p role="alert" className="lg-error rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-6">
                      {error}
                    </p>
                  ) : null}

                  <m.div variants={item}>
                    <button
                      type="submit"
                      disabled={otpBusy}
                      className="lg-btn relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl text-[14.5px] font-semibold text-white disabled:opacity-75"
                    >
                      {otpBusy ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      ) : otpStage === 'form' ? (
                        'ابعتلي الكود'
                      ) : (
                        'دخول'
                      )}
                    </button>
                  </m.div>
                </m.form>
              ) : (
                <m.form
                  onSubmit={submit}
                  className="mt-5 space-y-3.5"
                  initial="hidden"
                  animate="show"
                  variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.28 } } }}
                >
                  <m.div variants={item} className="space-y-1.5">
                    <label htmlFor="phone" className="lg-muted text-[12.5px]">
                      الإيميل أو رقم الهاتف
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      inputMode="email"
                      autoComplete="username"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="name@gmail.com أو 01xxxxxxxxx"
                      required
                      className="lg-input num h-12 w-full rounded-2xl px-3 text-[15px] tracking-wide focus:outline-none"
                    />
                  </m.div>

                  <m.div variants={item} className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <label htmlFor="password" className="lg-muted text-[12.5px]">
                        كلمة المرور
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgot(true);
                          setForgotPhone(phone);
                        }}
                        className="lg-faint text-[11.5px] transition-colors hover:opacity-100"
                      >
                        نسيت كلمة المرور؟
                      </button>
                    </div>
                    <IceField
                      id="password"
                      value={password}
                      onChange={(next) => {
                        setPassword(next);
                        if (frozen) {
                          setFrozen(false);
                          play('thaw');
                        }
                      }}
                      show={show}
                      onToggleShow={() => setShow((s) => !s)}
                      frozen={frozen}
                    />
                  </m.div>

                  <m.label variants={item} className="lg-muted flex cursor-pointer select-none items-center gap-2.5 text-[12.5px]">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded border-white/25 bg-transparent accent-[#11B8E8]"
                    />
                    تذكّرني على هذا الجهاز
                  </m.label>

                  {error ? (
                    <p role="alert" className="lg-error rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-6">
                      {error}
                    </p>
                  ) : null}

                  {codeSignIn ? (
                    <m.div variants={item}>
                      <button
                        type="button"
                        onClick={() => codeSignInForEmail()}
                        disabled={otpBusy}
                        className="lg-input flex h-11 w-full items-center justify-center rounded-2xl text-[13px] font-semibold disabled:opacity-70"
                      >
                        {otpBusy ? 'بنبعت الكود...' : 'ابعتلي كود على الإيميل'}
                      </button>
                    </m.div>
                  ) : null}

                  <m.div variants={item}>
                    <button
                      type="submit"
                      disabled={busy}
                      className="lg-btn relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl text-[14.5px] font-semibold text-white disabled:opacity-75"
                    >
                      {busy ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      ) : stage === 'done' ? (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 12.5l5 5L20 6.5" />
                        </svg>
                      ) : null}
                      {busy ? 'جارٍ التحقق...' : stage === 'done' ? 'تم الدخول' : 'دخول'}
                    </button>
                  </m.div>

                  <m.div variants={item} className="pt-1" style={bio ? undefined : { display: 'none' }}>
                    <div className="mb-3 flex items-center gap-3">
                      <span className="h-px flex-1 bg-white/10" />
                      <span className="lg-faint text-[10.5px]">أو</span>
                      <span className="h-px flex-1 bg-white/10" />
                    </div>
                    <button
                      type="button"
                      onClick={passkeySignIn}
                      disabled={passkeyBusy || busy}
                      className="lg-input flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[13.5px] font-semibold disabled:opacity-70"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                        <path d="M12 3c-3.3 0-6 2.7-6 6v3" />
                        <path d="M6 15v1.5a6 6 0 0 0 1.8 4.3" />
                        <path d="M12 7c-1.1 0-2 .9-2 2v4c0 2.8.9 5 2.4 6.6" />
                        <path d="M18 9c0-3.3-2.7-6-6-6" />
                        <path d="M18 9v4c0 1.6-.2 3.1-.7 4.5" />
                      </svg>
                      {passkeyBusy ? 'بيتأكد…' : 'ادخل بالبصمة'}
                    </button>
                  </m.div>

                  <m.p variants={item} className="lg-faint pt-0.5 text-center text-[10.5px] leading-5">
                    الدخول محمي، والصلاحيات يُتحقق منها على السيرفر.
                  </m.p>
                </m.form>
              )}
            </m.div>
          </m.div>
        </div>

        <p className="lg-faint pb-2 text-center text-[10.5px] tracking-[0.18em]">منصة {BRAND.name}</p>
      </div>
    </main>
  );
}
