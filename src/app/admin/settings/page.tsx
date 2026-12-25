import Link from 'next/link';
import { requireOwner } from '../../../lib/session';
import { ShieldCheck } from '../../../components/icons/ShieldCheck';
import { GraduationCap } from '../../../components/icons/GraduationCap';
import { SettingsSearch } from '../../../components/admin/settings-search';
import { q } from '../../../lib/db';
import { getAiSettings, getExamDefaults, getNotificationPrefs } from '../../../lib/settings';
import { AiToggle } from '../../../components/admin/ai-toggle';
import { NotifyToggle } from '../../../components/admin/settings/notify-toggle';
import { BackupPanel } from '../../../components/admin/settings/backup-panel';
import { AccountPanel } from '../../../components/admin/settings/account-panel';
import { DangerZone } from '../../../components/admin/settings/danger-zone';
import { purgeStagingAction, storageStats, testDataPreview } from './actions';

export const dynamic = 'force-dynamic';

function bytes(n: number): string {
  if (!n) return '0';
  if (n < 1024) return `${n} بايت`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} كيلو`;
  return `${(n / (1024 * 1024)).toFixed(1)} ميجا`;
}

function Card({
  title,
  subtitle,
  children,
  tone,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  tone?: 'plain' | 'danger';
}) {
  return (
    <section
      data-settings-card
      data-settings-title={title}
      className={tone === 'danger' ? 'glass rounded-[26px] border border-red-500/20 p-5' : 'glass rounded-[26px] p-5'}
    >
      <header className="mb-4">
        <h2 className="font-display text-[16.5px] font-black text-ivory">{title}</h2>
        {subtitle ? <p className="mt-1.5 text-[11.5px] leading-6 text-ivory/45">{subtitle}</p> : null}
      </header>
      {children}
    </section>
  );
}

const field =
  'h-11 w-full min-w-0 rounded-2xl bg-tint/[0.06] px-4 text-[13px] text-ivory placeholder:text-ivory/35 focus:bg-tint/[0.09] focus:outline-none';

import { SoundSettings } from '../../../components/sound-settings';

export default async function AdminSettingsPage() {
  await requireOwner();
  const [ai, defaults, prefs, subjects, storage, testData] = await Promise.all([
    getAiSettings(),
    getExamDefaults(),
    getNotificationPrefs(),
    q<{ id: string; name_ar: string }>(`select id, name_ar from commerce.subjects order by sort_order asc, name_ar asc`),
    storageStats(),
    testDataPreview(),
  ]);
  const admins = await q<{ id: string; full_name: string; phone: string; admin_scope: string | null }>(
    `select id, full_name, phone, admin_scope from commerce.users where role = 'admin' order by (admin_scope = 'owner') desc, created_at asc`,
  );
  const keyReady = (process.env.GEMINI_API_KEY ?? '').trim().length > 20 || (process.env.OPENAI_API_KEY ?? '').trim().length > 20;

  return (
    <div className="mx-auto w-full max-w-[860px]">
      <header className="mb-6">
        <p className="text-[11px] tracking-[0.18em] text-lime-ink/70">الإدارة</p>
        <h1 className="mt-1 font-display text-[26px] font-black text-ivory">الإعدادات</h1>
        <p className="mt-2 text-[13px] leading-6 text-ivory/55">كل حاجة تخص تشغيل المنصة من مكان واحد. التغيير يُحفظ فورًا.</p>
      </header>

      <SettingsSearch />

      <div className="space-y-4">
        <Card title="الفريق والصلاحيات" subtitle="إدارة الأدمنز بقت في مكان واحد: صفحة «الأدمنز» — تضيف أدمن، تحدد صلاحياته، وتشوف آخر شغله.">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/admins"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-ivory/15 px-4 text-[12px] text-ivory/80 transition-colors hover:border-lavender/40 hover:text-ivory"
            >
              <ShieldCheck className="h-4 w-4 text-lime-ink" />
              افتح صفحة الأدمنز
            </Link>
            <span className="num text-[11px] text-ivory/40">{admins.length} أدمن</span>
          </div>
        </Card>

        <h2 data-settings-group className="pt-2 font-display text-[15px] font-black text-ivory/80">البيانات والنسخ</h2>
        <Card title="نسخة احتياطية" subtitle="ملف واحد ترجّع بيه كل حاجة لو حصل خراب.">
          <BackupPanel />
        </Card>


        <h2 data-settings-group className="pt-2 font-display text-[15px] font-black text-ivory/80">التنبيهات والمساحة</h2>
        <Card title="الإشعارات" subtitle="كل نوع لوحده — اللي تقفله مش هيوصلك على تليجرام.">
          <div className="divide-y divide-ivory/[0.07]">
            <NotifyToggle kind="signup" initial={prefs.signup} label="طالب جديد" hint="لما يتضاف حساب طالب جديد، فردي أو بالجملة." />
            <NotifyToggle kind="exam_finished" initial={prefs.exam_finished} label="انتهاء امتحان" hint="لما طالب يسلّم امتحان: اسمه والدرجة." />
            <NotifyToggle kind="question_report" initial={prefs.question_report} label="سؤال فيه شكوى" hint="لما طالب يبلّغ إن سؤال فيه غلط أو ناقص." />
            <NotifyToggle kind="publish" initial={prefs.publish} label="النشر والإعلانات" hint="لما ينزل اختبار أو ملخص أو إعلان للطلبة." />
          </div>
          <div className="mt-4 flex items-start justify-between gap-4 rounded-2xl bg-tint/[0.03] p-3.5">
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-ivory">الذكاء الاصطناعي</p>
              <p className="mt-1.5 text-[11px] leading-5 text-ivory/50">
                عند الإيقاف تختفي أدوات الذكاء الاصطناعي من واجهة الطلاب والإدارة، ويتوقف أي نداء لمزوّد الخدمة.
              </p>
              <p className="mt-1.5 text-[10.5px] text-ivory/35">
                {keyReady ? 'مفتاح الخدمة مُهيّأ على الخادم.' : 'لا يوجد مفتاح خدمة مُهيّأ على الخادم.'}
              </p>
            </div>
            <AiToggle initial={ai.enabled} />
          </div>
        </Card>

        <Card title="أصوات الأدمن" subtitle="صوت التنبيه على جهازك انت بس — منفصل عن أصوات الطلبة.">
          <SoundSettings scope="admin" />
        </Card>

        <Card title="مساحة التخزين" subtitle="الملفات بتتخزن جوه الداتابيز نفسها، فالمساحة بتتحسب من هنا.">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'الإجمالي', value: bytes(storage.total_bytes) },
              { label: 'ملخصات وملفات', value: bytes(storage.materials_bytes) },
              { label: 'صور', value: bytes(storage.images_bytes) },
              { label: 'ملفات مؤقتة', value: bytes(storage.staging_bytes) },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-tint/[0.03] px-3 py-2.5">
                <p className="text-[10px] text-ivory/40">{s.label}</p>
                <p className="num mt-1 text-[13px] font-bold text-ivory">{s.value}</p>
              </div>
            ))}
          </div>

          <p className="mt-4 text-[11.5px] font-semibold text-ivory/70">أقدم الملفات</p>
          <ul className="mt-1.5 space-y-1">
            {storage.materials.length === 0 ? (
              <li className="text-[11px] text-ivory/35">مفيش ملفات.</li>
            ) : (
              storage.materials.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 text-[11px] text-ivory/50">
                  <span className="min-w-0 truncate">
                    {m.title} <span className="text-ivory/30">· {m.subject}</span>
                  </span>
                  <span className="num shrink-0 text-ivory/40">
                    {bytes(m.bytes)} · {m.created_at}
                  </span>
                </li>
              ))
            )}
          </ul>
          <p className="mt-2 text-[10.5px] leading-5 text-ivory/35">
            مسح ملف ملخص بيشيله من الطلبة، فبيتعمل من صفحة المادة نفسها وأنت شايف الملف.
          </p>
          <form action={purgeStagingAction} className="mt-3 flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-full bg-tint/[0.08] px-3.5 text-[11px] text-ivory/80 hover:bg-tint/[0.12]"
            >
              نضّف الملفات المؤقتة
            </button>
            <span className="num text-[10.5px] text-ivory/35">{storage.staging_chunks} قطعة مؤقتة</span>
          </form>
        </Card>

        <h2 data-settings-group className="pt-2 font-display text-[15px] font-black text-ivory/80">الحساب والتنظيف</h2>
        <Card title="منطقة الخطر" subtitle="اختار لكل حساب تجريبي: تمسحه ولا تسيبه — قبل ما الطلبة الحقيقيين يدخلوا." tone="danger">
          <DangerZone accounts={testData.accounts} />
        </Card>

        <Card title="حسابك" subtitle="كلمة المرور، والجلسات المفتوحة على أجهزتك.">
          <AccountPanel />
        </Card>
      </div>
    </div>
  );
}
