import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CircleHelp, Eye, Fingerprint } from 'lucide-react';
import { Mark } from '@/components/seal';

export const metadata: Metadata = { title: 'تسجيل الدخول', robots: { index: false } };

/* ─────────────────────────────────────────────────────────────────────────────
   The KEWEX sign-up, step for step, in سند's identity.
   Copied from the live screen and from its source (src/components/login-screen.tsx):
   same steps, same order, same wording. What changed is the material only.
   Steps are URLs, so the prototype moves without a byte of JavaScript:
     ?step=entry | code | password | existing | forgot
     ?role=admin          the administration card
     ?error=1             the server's refusal, shown in place
     ?busy=1              the button's waiting state
   ───────────────────────────────────────────────────────────────────────────── */

const WORDS = ['مساحتك الأكاديمية', 'مساحة موادك', 'مساحة اختباراتك'];

type Step = 'entry' | 'code' | 'password' | 'existing' | 'forgot';

const titleInk = { color: '#FFFFFF' } as const;
const muted = { color: 'hsl(var(--muted-foreground))' } as const;
const faint = { color: 'rgba(255,255,255,.45)' } as const;

function Field({ id, label, placeholder, ltr, type = 'text', digits, hint, action, reveal }: {
  id: string; label: string; placeholder?: string; ltr?: boolean; type?: string; digits?: boolean;
  hint?: string; action?: React.ReactNode; reveal?: boolean;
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
          placeholder={placeholder}
          dir={ltr ? 'ltr' : undefined}
          inputMode={digits ? 'numeric' : undefined}
          autoComplete="off"
          className={digits ? 'type-title' : 'type-body'}
          style={{
            width: '100%',
            height: 'var(--field-h)',
            background: 'var(--field-ink)',
            border: '1px solid rgba(255,255,255,.10)',
            borderRadius: 'var(--r-tile)',
            paddingInline: digits ? 0 : 'var(--sp-4)',
            textAlign: digits ? 'center' : ltr ? 'left' : 'right',
            color: '#FFFFFF',
            letterSpacing: digits ? '0.4em' : undefined,
            fontFamily: digits ? "'SanadFigures700', ui-sans-serif, system-ui, sans-serif" : undefined,
            outline: 'none',
            paddingInlineEnd: reveal ? 'var(--sp-8)' : undefined,
          }}
        />
        {reveal && (
          <span className="absolute inset-y-0 grid place-items-center" aria-hidden style={{ insetInlineEnd: 'var(--sp-4)', color: 'rgba(255,255,255,.45)' }}>
            <Eye size={18} strokeWidth={1.9} />
          </span>
        )}
      </div>
      {hint && <p className="type-micro mt-[var(--sp-2)]" style={faint}>{hint}</p>}
    </div>
  );
}

function Primary({ href, children, busy, busyLabel }: { href: string; children: string; busy?: boolean; busyLabel?: string }) {
  return (
    <Link href={href} className="type-title flex w-full items-center justify-center rounded-[var(--r-pill)]"
      style={{ height: 'var(--btn-h)', background: 'hsl(var(--accent))', color: '#FFFFFF', gap: 'var(--sp-2)' }}>
      {busy ? <><span className="sanad-spin" aria-hidden />{busyLabel ?? 'جارٍ الإرسال...'}</> : children}
    </Link>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p role="alert" className="type-caption flex items-start"
      style={{
        gap: 'var(--sp-2)', padding: 'var(--sp-3) var(--sp-4)', borderRadius: 'var(--r-tile)',
        background: 'rgba(240,72,79,.12)', border: '1px solid rgba(240,72,79,.34)', color: '#FF9A9D',
      }}>
      <span aria-hidden style={{ width: 'var(--sp-1)', alignSelf: 'stretch', background: 'var(--danger-ink)', borderRadius: 'var(--r-pill)' }} />
      {text}
    </p>
  );
}

function Roles({ admin }: { admin?: boolean }) {
  const cards = [
    { key: 'student', label: 'طالب', sub: 'حساب الطالب' },
    { key: 'admin', label: 'الإدارة', sub: 'حساب الإدارة' },
  ];
  return (
    <div className="grid grid-cols-2" style={{ gap: 'var(--sp-2)' }}>
      {cards.map((c) => {
        const on = (c.key === 'admin') === !!admin;
        return (
          <Link key={c.key} href={`/preview/signup?role=${c.key}&step=${c.key === 'admin' ? 'existing' : 'entry'}`}
            className="flex flex-col items-start rounded-[var(--r-tile)]"
            style={{
              padding: 'var(--sp-3) var(--sp-4)',
              gap: 'var(--sp-1)',
              background: on ? 'rgba(49,108,241,.16)' : 'rgba(255,255,255,.05)',
              border: `1px solid ${on ? 'hsl(var(--accent))' : 'rgba(255,255,255,.08)'}`,
            }}>
            <span className="type-title" style={{ color: on ? '#FFFFFF' : 'rgba(255,255,255,.72)' }}>{c.label}</span>
            <span className="type-micro" style={on ? { color: 'rgba(255,255,255,.62)' } : faint}>{c.sub}</span>
          </Link>
        );
      })}
    </div>
  );
}

function Seg({ active }: { active: 'new' | 'existing' }) {
  const items = [
    { key: 'new' as const, label: 'طالب جديد', href: '/preview/signup?step=entry' },
    { key: 'existing' as const, label: 'عندي حساب', href: '/preview/signup?step=existing' },
  ];
  return (
    <div className="flex items-center rounded-[var(--r-pill)]" style={{ background: 'rgba(255,255,255,.06)', padding: 'var(--sp-1)', gap: 'var(--sp-1)' }}>
      {items.map((it) => {
        const on = it.key === active;
        return (
          <Link key={it.key} href={it.href} className="type-caption flex-1 rounded-[var(--r-pill)] text-center"
            style={{
              padding: 'var(--sp-2) 0',
              background: on ? 'hsl(var(--accent))' : 'transparent',
              color: on ? '#FFFFFF' : 'hsl(var(--muted-foreground))',
              fontWeight: on ? 700 : 400,
              fontFamily: on ? "'SanadBold', 'SanadDisplay', system-ui, sans-serif" : undefined,
            }}>
            {it.label}
          </Link>
        );
      })}
    </div>
  );
}

export default async function Signup({ searchParams }: {
  searchParams: Promise<{ step?: string; role?: string; error?: string; busy?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const admin = sp.role === 'admin';
  const step: Step = (['entry', 'code', 'password', 'existing', 'forgot'] as const).includes(sp.step as Step)
    ? (sp.step as Step) : admin ? 'existing' : 'entry';
  const showError = sp.error === '1';
  const busy = sp.busy === '1';
  const email = 'name@example.com';

  const head = (
    <>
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
    </>
  );

  const roleBlock = <div style={{ marginTop: 'var(--sp-4)' }}><Roles admin={admin} /></div>;

  const form = (() => {
    if (step === 'entry') {
      return (
        <>
          <div style={{ marginTop: 'var(--sp-4)' }}><Seg active="new" /></div>
          <div className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
            <Field id="fullName" label="الاسم بالكامل" placeholder="زي ما هو في الكلية" />
            <Field id="email" label="الإيميل" placeholder="name@example.com" ltr type="email" />
            <p className="type-micro" style={{ ...faint, lineHeight: 1.6 }}>
              هنبعتلك كود على الإيميل. بعد أول دخول تحدد كلمة مرور، وتدخل بيها بعد كده.
            </p>
            {showError && <ErrorNote text="اكتب اسمك بالكامل زي ما هو في الكلية." />}
            <Primary href="/preview/signup?step=code" busy={busy} busyLabel="بنبعت الكود...">ابعتلي الكود</Primary>
          </div>
        </>
      );
    }

    if (step === 'code') {
      return (
        <>
          <div style={{ marginTop: 'var(--sp-4)' }}><Seg active="new" /></div>
          <div className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
            <Field id="otp" label={`الكود اللي وصلك على ${email}`} placeholder="______" ltr digits />
            <div className="flex items-center justify-between">
              <Link href="/preview/signup?step=entry" className="type-micro" style={faint}>غيّر الإيميل</Link>
              <Link href="/preview/signup?step=code&busy=1" className="type-micro" style={faint}>ابعت الكود تاني</Link>
            </div>
            {showError && <ErrorNote text="الكود مش مظبوط. جرّب تاني." />}
            <Primary href="/preview/signup?step=password" busy={busy} busyLabel="بنراجع الكود...">دخول</Primary>
          </div>
        </>
      );
    }

    if (step === 'password') {
      return (
        <>
          <div className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
            <div>
              <p className="type-title" style={titleInk}>حدد كلمة مرور لحسابك</p>
              <p className="type-micro mt-[var(--sp-1)]" style={{ ...faint, lineHeight: 1.6 }}>
                دخلت بالكود. حدد كلمة مرور مرة واحدة، وبعدها تدخل بالإيميل وكلمة المرور على طول.
              </p>
            </div>
            <Field id="newPassword" label="كلمة المرور الجديدة" placeholder="٨ حروف أو أكتر" ltr type="password" />
            <Field id="newPassword2" label="أكد كلمة المرور" placeholder="اكتبها تاني" ltr type="password" />
            {showError && <ErrorNote text="الكلمتين مش زي بعض." />}
            <Primary href="/preview/home" busy={busy} busyLabel="بنحفظ...">احفظ كلمة المرور وادخل</Primary>
            <Link href="/preview/home" className="type-micro block text-center" style={faint}>أأجلها دلوقتي</Link>
          </div>
        </>
      );
    }

    if (step === 'forgot') {
      return (
        <>
          <div className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
            <Field id="reset" label="الإيميل أو رقم الهاتف" placeholder="name@gmail.com أو 01xxxxxxxxx" />
            <p className="type-micro" style={{ ...faint, lineHeight: 1.6 }}>
              لو الإيميل مسجل، بيوصلك كود عليه. ولو الرقم، الطلب بيوصل الإدارة وبنسلّمك كلمة مرور مؤقتة.
            </p>
            <div className="flex items-center" style={{ gap: 'var(--sp-4)' }}>
              <Primary href="/preview/signup?step=forgot&busy=1" busy={busy} busyLabel="جارٍ الإرسال...">إرسال الطلب</Primary>
              <Link href="/preview/signup?step=existing" className="type-caption shrink-0" style={muted}>رجوع</Link>
            </div>
          </div>
        </>
      );
    }

    /* existing account: phone or email plus a password */
    return (
      <>
        {!admin && <div style={{ marginTop: 'var(--sp-4)' }}><Seg active="existing" /></div>}
        <div className="space-y-[var(--sp-3)]" style={{ marginTop: 'var(--sp-4)' }}>
          <Field id="phone" label="الإيميل أو رقم الهاتف" placeholder="name@gmail.com أو 01xxxxxxxxx" />
          <Field id="password" label="كلمة المرور" type="password" ltr reveal action={
            <Link href="/preview/signup?step=forgot" className="type-micro" style={faint}>نسيت كلمة المرور؟</Link>
          } />
          <label className="type-caption flex cursor-pointer select-none items-center" style={{ gap: 'var(--sp-3)', ...muted }}>
            <span className="grid place-items-center" aria-hidden
              style={{ width: 'var(--sp-5)', height: 'var(--sp-5)', borderRadius: 'var(--sp-1)', border: '1px solid rgba(255,255,255,.28)' }} />
            تذكّرني على هذا الجهاز
          </label>
          {showError && <ErrorNote text="الإيميل أو رقم الهاتف أو كلمة المرور غير صحيحة" />}
          <Primary href="/preview/home" busy={busy} busyLabel="جارٍ التحقق...">دخول</Primary>
          <div className="flex items-center" style={{ gap: 'var(--sp-3)' }}>
            <span style={{ height: 'var(--hairline)', flex: 1, background: 'rgba(255,255,255,.10)' }} aria-hidden />
            <span className="type-micro" style={faint}>أو</span>
            <span style={{ height: 'var(--hairline)', flex: 1, background: 'rgba(255,255,255,.10)' }} aria-hidden />
          </div>
          <Link href="/preview/home" className="type-caption flex w-full items-center justify-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--btn-h)', gap: 'var(--sp-2)', border: '1px solid rgba(255,255,255,.16)', color: '#FFFFFF', fontWeight: 700 }}>
            <Fingerprint size={20} strokeWidth={1.8} />
            ادخل بالبصمة
          </Link>
          <p className="type-micro text-center" style={{ ...faint, lineHeight: 1.6 }}>
            الدخول محمي، والصلاحيات يُتحقق منها على السيرفر.
          </p>
        </div>
      </>
    );
  })();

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
            <div className="ref-rise">
              {head}
              {roleBlock}
              {form}
            </div>
          </div>
        </div>

        <p className="type-micro text-center" style={{ ...muted, letterSpacing: '0.18em' }}>منصة {BRAND.name}</p>
      </main>
    </div>
  );
}
