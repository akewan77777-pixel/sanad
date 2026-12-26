import Link from 'next/link';
import { requireUser } from '../../../lib/session';
import { one, q } from '../../../lib/db';
import { formatDateTime, formatDateTimeFull, formatRelative } from '../../../lib/format';
import { cookies } from 'next/headers';
import { sha256 } from '../../../lib/auth';
import { describeDevice } from '../../../lib/device';
import { SessionList } from '../../../components/session-list';
import { SanadNav } from '../../../components/sanad-nav';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { Alert, Badge } from '../../../components/ui';
import { ThemeSwitch } from '../../../components/theme-switch';
import { LogoutButton } from '../../../components/logout-button';
import {
  LazyAssistantStyleSettings as AssistantStyleSettings,
  LazyCharacterPicker as CharacterPicker,
  LazyPasskeySettings as PasskeySettings,
  LazySoundSettings as SoundSettings,
} from '../../../components/settings/lazy-widgets';
import { PushToggle } from '../../../components/push-toggle';
import { TelegramLinkCard } from '../../../components/telegram-link-card';
import { InstallRow } from '../../../components/install-row';
import { WhatsappLogo } from '../../../components/icons/WhatsappLogo';
import { botUsername, telegramConfigured } from '../../../lib/telegram';
import { BellRinging } from '../../../components/icons/BellRinging';
import { changePassword, markNotificationsRead, revokeSession, updateProfile } from '@/app/(app)/settings/actions';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ force?: string; ok?: string; err?: string }> }) {
  const { force, ok, err } = await searchParams;
  const user = await requireUser();

  const [profile, sessions, notifications, tg] = await Promise.all([
    q<{ full_name: string; phone: string | null; email: string | null; role: string; created_at: string; last_login_at: string | null; student_code: string | null; avatar_key: string | null; avatar_options: unknown }>(
      `select full_name, phone, email, role, created_at::text as created_at, last_login_at::text as last_login_at, student_code, avatar_key, avatar_options from commerce.users where id = $1`,
      [user.id],
    ),
    q<{ id: string; created_at: string; last_seen_at: string; ip: string | null; user_agent: string | null; token_hash: string }>(
      `select id, created_at::text as created_at, last_seen_at::text as last_seen_at, ip, user_agent, token_hash
         from commerce.sessions where user_id = $1 and revoked_at is null and expires_at > now()
        order by last_seen_at desc limit 10`,
      [user.id],
    ),
    q<{ id: string; title: string; body: string | null; read_at: string | null; created_at: string }>(
      `select id, title, body, read_at::text as read_at, created_at::text as created_at
         from commerce.notifications where user_id = $1 order by created_at desc limit 10`,
      [user.id],
    ),
    one<{ telegram_chat_id: string | null }>(`select telegram_chat_id from commerce.users where id = $1`, [user.id]),

  ]);

  const telegramChatId = tg?.telegram_chat_id ?? null;
  const telegramBot = telegramConfigured() ? botUsername() : 'fahimnotifybot';

  const me = profile[0];
  const currentToken = (await cookies()).get('c1_session')?.value;
  const currentHash = currentToken ? sha256(currentToken) : '';
  const sessionCards = sessions.map((s) => {
    const device = describeDevice(s.user_agent);
    return {
      id: s.id,
      label: device.label,
      kind: device.kind,
      lastSeen: formatRelative(s.last_seen_at),
      lastSeenExact: formatDateTimeFull(s.last_seen_at),
      isCurrent: Boolean(currentHash) && s.token_hash === currentHash,
      ip: s.ip,
      userAgent: s.user_agent,
    };
  });
  const unread = notifications.filter((n) => !n.read_at).length;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }} data-kx-slot="settings">
      <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden" style={{ padding: 'var(--row-gap) var(--page-margin) calc(var(--nav-h) + var(--sp-4))' }}>
      <div className="ref-rise" style={{ marginTop: 'var(--sp-5)' }}>
        <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الإعدادات</h1>
        <p className="type-caption mt-[var(--sp-2)]" style={{ color: 'hsl(var(--muted-foreground))' }}>بياناتك وأمان حسابك.</p>
      </div>

      {force || user.must_change_password ? (
        <div className="mt-6">
          <Alert tone="info">لازم تغيّر كلمة المرور المؤقتة قبل ما تبدأ استخدام المنصة.</Alert>
        </div>
      ) : null}

      <Link
        href="/me"
        className="glass-card group mt-8 flex items-center gap-3 rounded-[24px] p-4 transition-transform duration-300 hover:-translate-y-0.5"
      >
        <span className="sand-sculpt flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px]">
          <span className="font-display text-[15px] font-black text-ivory">أنا</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-semibold text-ivory">كارتك الخاص</span>
          <span className="mt-0.5 block text-[11px] text-muted">صورة الغلاف والصورة الشخصية، وكل نتايجك في الاختبارات.</span>
        </span>
        <ArrowLeft className="h-4 w-4 shrink-0 text-ivory/30 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.8} />
      </Link>

      <section className="glass gloss relative mt-10 overflow-hidden rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="heading-glow font-display text-[19px] font-black text-ivory">الإشعارات على الموبايل</h2>
            <p className="mt-1.5 text-[11.5px] leading-6 text-muted">إشعار حقيقي على شاشة الجهاز، مش بس جوه التطبيق.</p>
          </div>
          <BellRinging className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.6} />
        </div>
        <div className="mt-4">
          <PushToggle variant="switch" />
        </div>
      </section>

      <section className="glass gloss relative mt-10 overflow-hidden rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="heading-glow font-display text-[19px] font-black text-ivory">إشعارات تليجرام</h2>
            <p className="mt-1.5 text-[11.5px] leading-6 text-muted">بوت Kewax: مادة جديدة، نتيجتك، وتنبيه قبل الامتحان — من غير رقم.</p>
          </div>
          <WhatsappLogo className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.6} />
        </div>
        <div className="mt-4">
          <TelegramLinkCard linked={Boolean(telegramChatId)} bot={telegramBot} />
        </div>
      </section>

      <section className="glass gloss relative mt-10 overflow-hidden rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="heading-glow font-display text-[19px] font-black text-ivory">بياناتك وكلمة المرور</h2>
            <p className="mt-1.5 text-[11.5px] leading-6 text-muted">اسمك وبيانات دخولك وكلمة المرور في مكان واحد.</p>
          </div>
          <span className="num shrink-0 rounded-full bg-tint/[0.08] px-2.5 py-1 text-[10.5px] text-ivory/60">
            {me?.role === 'admin' ? 'حساب إدارة' : 'حساب طالب'}
          </span>
        </div>

        {ok || err ? (
          <div className="mt-4 space-y-2">
            {ok === 'profile' ? <Alert tone="success">تم حفظ الاسم.</Alert> : null}
            {ok === 'password' ? <Alert tone="success">تم تحديث كلمة المرور، وكل الأجهزة التانية اتقفلت.</Alert> : null}
            {err === 'name' ? <Alert tone="danger">الاسم لازم 3 حروف على الأقل.</Alert> : null}
            {err === 'pmatch' ? <Alert tone="danger">كلمتا المرور الجديدتان مش متطابقتين.</Alert> : null}
            {err === 'pweak' ? <Alert tone="danger">كلمة المرور الجديدة لازم 8 أحرف على الأقل وفيها حروف وأرقام.</Alert> : null}
            {err === 'pcurrent' ? <Alert tone="danger">كلمة المرور الحالية مش صحيحة.</Alert> : null}
          </div>
        ) : null}

        <div className="mt-5 grid gap-5 sm:grid-cols-[1.05fr_0.95fr] sm:gap-8">
          <form action={updateProfile} className="space-y-3.5">
            <h3 className="text-[12.5px] font-semibold text-ivory/80">البيانات الأساسية</h3>
            <div className="space-y-2">
              <label htmlFor="fullName" className="text-[12px] text-soft">الاسم</label>
              <input
                id="fullName"
                name="fullName"
                defaultValue={me?.full_name ?? ''}
                className="h-11 w-full rounded-2xl border border-tint/12 bg-tint/[0.06] px-4 text-[13.5px] focus:border-lime focus:outline-none dark:border-ivory/[0.12] dark:bg-tint/[0.03] dark:text-ivory"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="accountId" className="text-[12px] text-soft">{me?.email ? 'الإيميل' : 'رقم الهاتف'}</label>
              <input
                id="accountId"
                value={(me?.email ?? me?.phone ?? '') as string}
                readOnly
                dir="ltr"
                className="num h-11 w-full rounded-2xl border border-tint/[0.08] bg-tint/[0.03] px-4 text-start text-[13.5px] text-ivory/55 dark:border-ivory/[0.08] dark:bg-tint/[0.02] dark:text-ivory/55"
              />
              <p className="text-[11px] leading-5 text-muted">
                {me?.email
                  ? 'الإيميل ثابت — هو اللي بتدخل بيه، فتغييره بيحتاج حساب جديد.'
                  : 'الرقم ثابت — هو اللي بتدخل بيه، فتغييره بيحتاج حساب جديد.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="sand-sculpt inline-flex h-10 items-center rounded-2xl px-5 text-[12.5px] font-semibold text-ivory transition-transform duration-200 active:scale-[0.98]">
                حفظ الاسم
              </button>
              {me?.student_code ? <span className="num text-[11px] text-muted">كود {me.student_code}</span> : null}
            </div>
          </form>

          <form action={changePassword} className="space-y-3.5 rounded-[22px] bg-tint/[0.04] p-4 dark:bg-white/[0.03]">
            <h3 className="text-[12.5px] font-semibold text-ivory/80">كلمة المرور</h3>
            <div className="space-y-2">
              <label htmlFor="current" className="text-[12px] text-soft">كلمة المرور الحالية</label>
              <input id="current" name="current" type="password" required className="h-11 w-full rounded-2xl border border-tint/12 bg-tint/[0.06] px-4 text-[13.5px] focus:border-lime focus:outline-none dark:border-ivory/[0.12] dark:bg-tint/[0.03] dark:text-ivory" />
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="next" className="text-[12px] text-soft">الجديدة</label>
                <input id="next" name="next" type="password" required minLength={8} className="h-11 w-full rounded-2xl border border-tint/12 bg-tint/[0.06] px-4 text-[13.5px] focus:border-lime focus:outline-none dark:border-ivory/[0.12] dark:bg-tint/[0.03] dark:text-ivory" />
              </div>
              <div className="space-y-2">
                <label htmlFor="confirm" className="text-[12px] text-soft">تأكيد الجديدة</label>
                <input id="confirm" name="confirm" type="password" required minLength={8} className="h-11 w-full rounded-2xl border border-tint/12 bg-tint/[0.06] px-4 text-[13.5px] focus:border-lime focus:outline-none dark:border-ivory/[0.12] dark:bg-tint/[0.03] dark:text-ivory" />
              </div>
            </div>
            <button type="submit" className="inline-flex h-10 items-center rounded-2xl border border-tint/15 px-4 text-[12.5px] text-ivory/80 hover:border-lime dark:border-ivory/20 dark:text-ivory/80">
              تحديث كلمة المرور
            </button>
            <p className="text-[11px] leading-5 text-muted">8 أحرف على الأقل وفيها حروف وأرقام. تغييرها بيقفل باقي الأجهزة ويسيبك داخل من هنا.</p>
          </form>
        </div>
      </section>

      <InstallRow />

      <section className="glass gloss relative mt-10 overflow-hidden rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="heading-glow font-display text-[19px] font-black text-ivory">الأجهزة المفتوحة</h2>
            <p className="mt-1.5 text-[11.5px] leading-6 text-muted">الجلسات اللي داخلة بحسابك دلوقتي. اقفل أي جهاز مش عارفه.</p>
          </div>
        </div>
        <SessionList sessions={sessionCards} />
      </section>

      <CharacterPicker initial={(profile[0]?.avatar_options as Record<string, string> | null) ?? null} seed={user.id} />

      <PasskeySettings />

      <SoundSettings />

      <AssistantStyleSettings />

      <section className="sand relative mt-12 grid gap-8 overflow-hidden rounded-[28px] p-5 sm:grid-cols-2">
        <div>
          <h2 className="heading-glow font-display text-[19px] font-black text-ivory">المظهر</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-ivory">تغيير المظهر</p>
              <p className="mt-1 text-[11.5px] text-soft">الغامق هو الافتراضي، والفاتح عاجي. اختيارك محفوظ.</p>
            </div>
            <ThemeSwitch className="self-start" />
          </div>
          <h2 className="mt-8 font-display text-[17px] font-medium text-ivory dark:text-ivory">اللغة</h2>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone="gold">العربية</Badge>
            <span className="text-[11.5px] text-muted">واجهة إنجليزية قيد الإعداد</span>
          </div>
        </div>

      </section>

      <div className="mt-10">
        <LogoutButton />
      </div>
      <SanadNav active="الإعدادات" />
      </main>
    </div>
  );
}
