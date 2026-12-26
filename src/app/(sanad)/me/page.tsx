import Link from 'next/link';
import { SanadNav } from '../../../components/sanad-nav';
import { requireUser } from '../../../lib/session';
import { one, q } from '../../../lib/db';
import { formatDate, formatDateTime, percent } from '../../../lib/format';
import { PageHeader } from '../../../components/page-header';
import { EmptyState } from '../../../components/ui';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { ProfileImagePicker } from '../../../components/profile-image-picker';
import { CardQr } from '../../../components/card-qr';
import { ExamDateForm } from '../../../components/exam-date-form';
import { CalendarDots } from '../../../components/icons/CalendarDots';
import { Trash } from '../../../components/icons/Trash';
import { deleteExamDate } from '@/app/(app)/me/actions';
import { EIGHT } from '../../../lib/features';

export const dynamic = 'force-dynamic';

type Attempt = {
  id: string;
  exam_id: string;
  exam_title: string;
  subject_name: string;
  score: string | null;
  max_score: string | null;
  status: string;
  submitted_at: string | null;
  started_at: string;
};

const statusLabel: Record<string, string> = {
  graded: 'مصحّح',
  submitted: 'بانتظار التصحيح',
  in_progress: 'لم يكتمل',
};

function countdown(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'عدّى';
  const hours = Math.round(ms / 3_600_000);
  if (hours < 1) return 'فاضل أقل من ساعة';
  if (hours < 24) return `فاضل ${hours} ساعة`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'فاضل يوم' : days === 2 ? 'فاضل يومين' : `فاضل ${days} يوم`;
}

export default async function PrivatePage({ searchParams }: { searchParams: Promise<{ error?: string; slot?: string; exam?: string }> }) {
  const { error, slot, exam } = await searchParams;
  const user = await requireUser();

  const [me, attempts, examDates, subjectList] = await Promise.all([
    one<{ full_name: string; phone: string | null; email: string | null; student_code: string | null; section: string | null; created_at: string; has_avatar: boolean; has_cover: boolean; ver: string }>(
      `select full_name, phone, email, student_code, section, created_at::text as created_at,
              extract(epoch from updated_at)::bigint::text as ver,
              (avatar_data is not null) as has_avatar, (cover_data is not null) as has_cover
         from commerce.users where id = $1`,
      [user.id],
    ),
    q<Attempt>(
      `select a.id, a.exam_id, e.title as exam_title, s.name_ar as subject_name,
              a.score::text as score, a.max_score::text as max_score, a.status,
              a.submitted_at::text as submitted_at, a.started_at::text as started_at
         from commerce.attempts a
         join commerce.exams e on e.id = a.exam_id
         join commerce.subjects s on s.id = e.subject_id
        where a.user_id = $1
        order by coalesce(a.submitted_at, a.started_at) desc`,
      [user.id],
    ),
    q<{ id: string; title: string; exam_at: string; remind_hours: number; subject_name: string | null }>(
      `select d.id, d.title, d.exam_at::text as exam_at, d.remind_hours, s.name_ar as subject_name
         from commerce.exam_dates d
         left join commerce.subjects s on s.id = d.subject_id
        where d.user_id = $1 and d.exam_at > now() - interval '6 hours'
        order by d.exam_at asc
        limit 12`,
      [user.id],
    ).catch(() => []),
    q<{ id: string; name_ar: string }>(`select id, name_ar from commerce.subjects where is_published order by sort_order asc`).catch(() => []),
  ]);

  const initials = (me?.full_name ?? '').trim().charAt(0) || 'ك';
  const finished = attempts.filter((a) => a.status !== 'in_progress');
  const graded = finished.filter((a) => a.status === 'graded');
  const avg =
    graded.length > 0
      ? Math.round(
          graded.reduce((sum, a) => sum + percent(Number(a.score ?? 0), Number(a.max_score ?? 0)), 0) / graded.length,
        )
      : 0;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden" style={{ padding: 'var(--row-gap) var(--page-margin) calc(var(--nav-h) + var(--sp-4))' }}>
      <PageHeader eyebrow="كارتك" title="كارتك الخاص" description="صورتك وغلافك، وكل نتايجك في الاختبارات في مكان واحد." />

      {exam === 'saved' ? (
        <p className="mt-5 rounded-2xl border border-emerald/30 bg-emerald/10 px-4 py-3 text-[12.5px] leading-7 text-emerald">
          الامتحان اتسجل، وهيجيلك تذكير قبل معاده.
        </p>
      ) : null}
      {exam === 'bad' ? (
        <p className="mt-5 rounded-2xl border border-coral/30 bg-coral/10 px-4 py-3 text-[12.5px] leading-7 text-coral">
          لازم اسم امتحان وتاريخ صح في المستقبل.
        </p>
      ) : null}

      {error ? (
        <p className="mt-5 rounded-2xl border border-red-400/30 bg-red-500/12 px-4 py-3 text-[12.5px] leading-7 text-red-800 dark:text-red-200">
          {error === 'size'
            ? slot === 'avatar'
              ? 'صورة البروفايل لازم تكون أقل من 2 ميجا.'
              : 'صورة الغلاف لازم تكون أقل من 4 ميجا.'
            : 'الملف لازم يكون صورة صحيحة (JPG أو PNG أو WebP).'}
        </p>
      ) : null}

      {/* profile card */}
      <section className="glass-card mt-6 overflow-hidden rounded-[28px]">
        <ProfileImagePicker slot="cover" label="تغيير صورة الغلاف" className="group relative block h-36 w-full overflow-hidden">
          {me?.has_cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/profile/${user.id}/cover?v=${me.ver}`} alt="صورة الغلاف" fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
          ) : (
            <div className="sand-sculpt flex h-full w-full items-end justify-end p-2">
              <span className="rounded-full bg-black/35 px-2 py-1 text-[9.5px] font-bold text-white">أضف صورة غلاف</span>
            </div>
          )}
        </ProfileImagePicker>

        <div className="relative px-5 pb-5">
          <div className="-mt-10 flex items-end justify-between gap-3">
            <ProfileImagePicker
              slot="avatar"
              label="تغيير صورة البروفايل"
              className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-white dark:border-[#10101B] dark:bg-[#10101B]"
            >
              {me?.has_avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/profile/${user.id}/avatar?v=${me.ver}`} alt="صورة البروفايل" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              ) : (
                <span className="sand-sculpt flex h-full w-full items-center justify-center rounded-full font-display text-[26px] font-black text-ivory">
                  {initials}
                </span>
              )}
            </ProfileImagePicker>

          </div>

          <h2 className="mt-3 font-display text-[21px] font-black text-ivory">{me?.full_name}</h2>

          <p className="num mt-1 text-[11.5px] text-muted">
            {me?.student_code ? `كود ${me.student_code} · ` : ''}
            {me?.section ? `${me.section} · ` : ''}
            عضو من {formatDate(me?.created_at ?? '')}
          </p>
          <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-[20px] border border-tint/12 bg-tint/[0.05]">
            <div className="px-4 py-3 text-center">
              <p className="num font-display text-[26px] font-black leading-none text-ivory">{attempts.length}</p>
              <p className="mt-1.5 text-[10px] tracking-wide text-muted">محاولة</p>
            </div>
            <div className="border-r border-tint/12 px-4 py-3 text-center">
              <p className="num font-display text-[26px] font-black leading-none text-ivory">
                <span dir="ltr">{avg}%</span>
              </p>
              <p className="mt-1.5 text-[10px] tracking-wide text-muted">متوسط</p>
            </div>
          </div>


          <div className="mt-4 flex items-center gap-3 rounded-[20px] border border-tint/10 bg-tint/[0.03] p-2.5">
            <CardQr size={84} caption={false} />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-ivory">امسح الكود وافتح بوت تليجرام</p>
              <p className="mt-0.5 text-[9.5px] leading-5 text-muted">تفتح البوت مرة واحدة، وتوصلك عليه إشعارات الملخصات والاختبارات.</p>
              <p className="num mt-1 text-[9px] text-muted/80" dir="ltr">t.me/fahimnotifybot</p>
            </div>
          </div>
        </div>
      </section>

      {/* exams he set himself */}
      {EIGHT ? (
      <section className="mt-8">
        <div className="flex items-center justify-between pb-3">
          <h2 className="font-display text-[17px] font-medium text-ivory">امتحاناتك الجاية</h2>
          <CalendarDots className="h-4 w-4 text-muted" strokeWidth={1.6} />
        </div>

        {examDates.length === 0 ? (
          <p className="mb-3 text-[11.5px] leading-6 text-ivory/40">
            حدد معاد امتحانك، وهيوصلك تذكير قبلها على التطبيق وعلى الموبايل.
          </p>
        ) : (
          <ul className="mb-3 space-y-2">
            {examDates.map((d) => {
              const past = new Date(d.exam_at).getTime() < Date.now();
              return (
                <li key={d.id} className={`glass flex items-center gap-3 rounded-[20px] px-4 py-3 ${past ? 'opacity-55' : ''}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ivory">{d.title}</span>
                    <span className="num mt-1 block text-[10.5px] text-muted">
                      {formatDateTime(d.exam_at)}
                      {d.subject_name ? ` · ${d.subject_name}` : ''} · قبلها {d.remind_hours} ساعة
                    </span>
                  </span>
                  <span className={`num shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${past ? 'bg-tint/10 text-ivory/50' : 'bg-lime/15 text-lime-ink'}`}>
                    {countdown(d.exam_at)}
                  </span>
                  <form action={deleteExamDate}>
                    <input type="hidden" name="id" value={d.id} />
                    <button type="submit" aria-label="مسح الامتحان" className="text-ivory/30 transition-colors hover:text-coral">
                      <Trash className="h-3.5 w-3.5" strokeWidth={1.7} />
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}

        <ExamDateForm subjects={subjectList} />
      </section>
      ) : null}

      {/* results */}
      <section className="mt-8">
        <div className="flex items-center justify-between pb-3">
          <h2 className="font-display text-[17px] font-medium text-ivory">نتايجك في الاختبارات</h2>
        </div>

        {finished.length === 0 ? (
          <EmptyState title="لسه مفيش نتايج" body="أول ما تخلّص اختبار، هتلاقي درجتك ونسبتك هنا." />
        ) : (
          <ul className="space-y-2.5">
            {finished.map((a) => {
              const max = Number(a.max_score ?? 0);
              const score = Number(a.score ?? 0);
              const pct = percent(score, max);
              const tone = a.status === 'graded' ? 'done' : 'pending';
              return (
                <li key={a.id}>
                  <Link
                    href={`/exams/${a.exam_id}`}
                    className="glass-card group flex items-center gap-3 rounded-[22px] p-3 transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ivory">{a.exam_title}</span>
                      <span className="num mt-1 block text-[10.5px] text-muted">
                        {a.subject_name} · {formatDateTime(a.submitted_at ?? a.started_at)}
                      </span>
                    </span>
                    <span className="shrink-0 text-left">
                      <span dir="ltr" className="num block text-[13px] font-bold text-ivory">
                        {score} / {max}
                      </span>
                      <span className={`num block text-[10.5px] ${tone === 'done' ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'}`}>
                        {pct}% · {statusLabel[a.status] ?? a.status}
                      </span>
                    </span>
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-ivory/25 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.8} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <SanadNav active="الإعدادات" />
      </main>
    </div>
  );
}
