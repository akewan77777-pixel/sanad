import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';
import { ClipboardCheck } from '../../../../components/icons/ClipboardCheck';
import { FileText } from '../../../../components/icons/FileText';
import { PlayCircle } from '../../../../components/icons/PlayCircle';
import { requireUser } from '../../../../lib/session';
import { one, q } from '../../../../lib/db';
import { slugVariants } from '../../../../lib/slug';
import { cleanMaterialTitle, formatDate, formatDuration, percent } from '../../../../lib/format';
import { BookOpen } from '../../../../components/icons/BookOpen';
import { SubjectIcon } from '../../../../components/subject-icon';
import { EmptyState, Progress } from '../../../../components/ui';
import { SHARE_CARD } from '../../../../lib/features';
import { LectureUpload } from '../../../../components/lecture-upload';
import { isAiEnabled } from '../../../../lib/settings';
import { EIGHT } from '../../../../lib/features';

export const dynamic = 'force-dynamic';

type Subject = { id: string; slug: string; name_ar: string; name_en: string | null; description: string | null; intro: string | null; accent: string; icon: string };
type Lesson = { id: string; title: string; unit_id: string | null; duration_seconds: number | null; completed_at: string | null; position_seconds: number | null };

export default async function SubjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const slug = slugVariants(rawSlug);
  const user = await requireUser();

  const subject = await one<Subject>(
    `select id, slug, name_ar, name_en, description, intro, accent, icon from commerce.subjects where slug = any($1::text[]) and is_published limit 1`,
    [slug],
  );
  if (!subject) notFound();

  const [units, lessons, materials, exams, questionBank] = await Promise.all([
    q<{ id: string; title: string }>(`select id, title from commerce.units where subject_id = $1 order by sort_order asc`, [subject.id]),
    q<Lesson>(
      `select l.id, l.title, l.unit_id, l.duration_seconds, lp.completed_at::text as completed_at, lp.position_seconds
         from commerce.lessons l
         left join commerce.lesson_progress lp on lp.lesson_id = l.id and lp.user_id = $2
        where l.subject_id = $1 and l.is_published
        order by l.sort_order asc, l.created_at asc`,
      [subject.id, user.id],
    ),
    q<{ id: string; title: string; file_name: string; page_count: number | null; created_at: string; done: boolean }>(
      `select m.id, m.title, m.file_name, m.page_count, m.created_at,
              exists(select 1 from commerce.material_views v where v.material_id = m.id and v.user_id = $2) as done
         from commerce.materials m
        where m.subject_id = $1 and m.is_published order by m.created_at desc`,
      [subject.id, user.id],
    ),
    q<{
      id: string; title: string; kind: string; duration_minutes: number | null;
      questions: string; attempt_status: string | null; attempt_score: string | null; attempt_max: string | null;
    }>(
      `select e.id, e.title, e.kind, e.duration_minutes,
              (select count(*) from commerce.questions qq where qq.exam_id = e.id)::text as questions,
              (select case
                        when a.status = 'in_progress' and e.duration_minutes is not null
                         and a.started_at + (e.duration_minutes * interval '1 minute') <= now() then null
                        else a.status end
                from commerce.attempts a
                where a.exam_id = e.id and a.user_id = $2
                order by a.started_at desc limit 1) as attempt_status,
              (select a.score::text from commerce.attempts a
                where a.exam_id = e.id and a.user_id = $2
                order by a.started_at desc limit 1) as attempt_score,
              (select a.max_score::text from commerce.attempts a
                where a.exam_id = e.id and a.user_id = $2
                order by a.started_at desc limit 1) as attempt_max
         from commerce.exams e
        where e.subject_id = $1 and e.is_published and (e.publish_at is null or e.publish_at <= now())
        order by e.created_at desc`,
      [subject.id, user.id],
    ),
    one<{ n: string }>(
      `select count(*)::text as n from commerce.questions q
         join commerce.exams e on e.id = q.exam_id
        where e.subject_id = $1 and e.is_published`,
      [subject.id],
    ),
  ]);

  const aiEnabled = user.role === 'admin' ? await isAiEnabled().catch(() => false) : false;
  const hasContent = lessons.length > 0 || materials.length > 0 || exams.length > 0;
  const done = lessons.filter((l) => l.completed_at).length;
  const opened = materials.filter((m) => m.done).length;
  const tried = exams.filter((e) => e.attempt_status).length;
  const totalUnits = lessons.length + materials.length + exams.length;
  const pct = totalUnits ? percent(Math.min(done, lessons.length) + opened + Math.min(tried, exams.length), totalUnits) : 0;
  const grouped = units.map((u) => ({ ...u, items: lessons.filter((l) => l.unit_id === u.id) }));
  const loose = lessons.filter((l) => !l.unit_id || !units.some((u) => u.id === l.unit_id));

  return (
    <div className="mx-auto max-w-[1160px]">
      <Link href="/subjects" className="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-ivory dark:hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> كل المواد
      </Link>

      <header className="mt-6 grid gap-8 pb-9 lg:grid-cols-[1fr_260px] lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-2xl border"
              style={{ borderColor: `${subject.accent}33`, backgroundColor: `${subject.accent}12`, color: subject.accent }}
            >
              <SubjectIcon name={subject.icon} className="h-5 w-5" />
            </span>
            {subject.name_en ? (
              <span className="hidden font-editorial text-[11px] uppercase tracking-[0.22em] text-muted sm:inline">{subject.name_en}</span>
            ) : null}
          </div>
          <h1 className="mt-5 font-display text-[clamp(1.9rem,4.4vw,2.9rem)] font-medium leading-tight text-ivory dark:text-ivory">{subject.name_ar}</h1>
          {subject.description ? <p className="mt-3 max-w-[58ch] text-[13.5px] leading-8 text-soft">{subject.description}</p> : null}
          {subject.intro ? <p className="mt-4 max-w-[62ch] text-[13px] leading-8 text-ivory/70 dark:text-ivory/60">{subject.intro}</p> : null}
        </div>
        <div className="space-y-3">
          <Link
            href={`/subjects/${encodeURIComponent(subject.slug)}/explain`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-tint/[0.07] px-5 text-[12.5px] font-semibold text-ivory transition-colors hover:bg-tint/[0.12]"
          >
            <BookOpen className="h-4 w-4" />
            الشرح
          </Link>
          {aiEnabled ? <LectureUpload subjectId={subject.id} /> : null}
          {SHARE_CARD ? (
            <Link href={`/subjects/${encodeURIComponent(subject.slug)}/quiz`} className="inline-flex h-11 items-center justify-center rounded-full bg-gradient-to-l from-[#8b7cf6] to-[#5b4bd6] px-5 text-[12.5px] font-black text-white">
              كويز ٦٠ ثانية
            </Link>
          ) : null}
          <div className="flex items-baseline justify-between text-[11.5px] text-soft">
            <span>تقدمك في المادة</span>
            <span className="num text-ivory dark:text-ivory">{pct}%</span>
          </div>
          <Progress value={pct} />
          {EIGHT && materials.length > 0 ? (
            <div className="rounded-[18px] bg-tint/[0.05] px-3.5 py-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] text-soft">الملفات اللي خلصتها</span>
                <span className="num text-[12.5px] font-semibold text-ivory">
                  {materials.filter((m) => m.done).length} من {materials.length}
                </span>
              </div>
              <div className="mt-2">
                <Progress value={Math.round((materials.filter((m) => m.done).length / materials.length) * 100)} />
              </div>
            </div>
          ) : null}
          <div className="num flex justify-between text-[11px] text-muted">
            {lessons.length > 0 ? <span>{lessons.length} محاضرة</span> : null}
            {materials.length > 0 ? <span>{materials.length} ملخص</span> : null}
            {exams.length > 0 ? <span>{exams.length} اختبار</span> : null}
            {lessons.length + materials.length + exams.length === 0 ? <span>مفيش محتوى منشور بعد</span> : null}
          </div>
        </div>
      </header>

      {!hasContent ? (
        <div className="mt-10">
          <EmptyState
            title="المحتوى لم يُنشر بعد"
            body="لا توجد محاضرات أو ملخصات أو اختبارات متاحة في هذه المادة حتى الآن. ستظهر هنا بمجرد إتاحتها."
          />
        </div>
      ) : (
      <div className={`mt-10 grid gap-12 ${materials.length > 0 || exams.length > 0 ? 'lg:grid-cols-[1.35fr_0.65fr] lg:gap-16' : ''}`}>
        {lessons.length > 0 ? (
        <section>
          <h2 className="font-display text-[19px] font-medium text-ivory dark:text-ivory">المنهج</h2>
          <ul className="mt-5 space-y-1">
            {lessons.map((l) => (
              <LessonRow key={l.id} lesson={l} accent={subject.accent} />
            ))}
          </ul>
        </section>
        ) : null}

        <aside className={`space-y-10 ${materials.length === 0 && exams.length === 0 ? 'hidden' : ''}`}>
          {materials.length > 0 ? (
          <div>
            <div className="flex items-center justify-between pb-3">
              <h2 className="font-display text-[16px] font-medium text-ivory dark:text-ivory">الملخصات</h2>
              <FileText className="h-4 w-4 text-muted" strokeWidth={1.6} />
            </div>
            {(
              <ul className="mt-2 space-y-1 ">
                {materials.map((m) => (
                  <li key={m.id}>
                    <Link href={`/library/${m.id}`} className="group flex items-center justify-between gap-3 py-3">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] text-ivory group-hover:text-lime-deep dark:text-ivory dark:group-hover:text-lime-ink">{cleanMaterialTitle(m.title)}</span>
                        <span className="num mt-0.5 block text-[10.5px] text-muted">{formatDate(m.created_at)}{m.page_count ? ` · ${m.page_count} صفحة` : ''}</span>
                      </span>
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-ivory/25 transition-transform group-hover:-translate-x-0.5 dark:text-ivory/25" strokeWidth={1.8} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          ) : null}

          {exams.length > 0 ? (
          <div>
            <div className="flex items-center justify-between pb-3">
              <h2 className="font-display text-[16px] font-medium text-ivory dark:text-ivory">الاختبارات</h2>
              <ClipboardCheck className="h-4 w-4 text-muted" strokeWidth={1.6} />
            </div>
            {(
              <ul className="mt-2 space-y-1 ">
                {exams.map((e) => {
                  const status = e.attempt_status;
                  const finished = status === 'graded' || status === 'submitted';
                  const cta = status === 'in_progress' ? 'كمّل الاختبار' : finished ? 'النتيجة' : 'ابدأ الاختبار';
                  return (
                    <li key={e.id}>
                      <Link
                        href={`/exams/${e.id}`}
                        className="glass-card exam-card group flex items-center gap-3 rounded-[24px] p-3 transition-transform duration-300 hover:-translate-y-0.5"
                      >
                        <span className="sand-sculpt flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px]">
                          <ClipboardCheck className="h-[18px] w-[18px] text-ivory" strokeWidth={1.9} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-semibold text-ivory">
                            {e.title.trim() ? e.title : 'اختبار بدون عنوان'}
                          </span>
                          <span className="num mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-muted">
                            <span>{e.questions} سؤال</span>
                            {e.duration_minutes ? <span>{e.duration_minutes} دقيقة</span> : null}
                            {finished && e.attempt_score !== null ? (
                              <span className="inline-flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                                درجتك {Number(e.attempt_score)} من {Number(e.attempt_max ?? 0)}
                              </span>
                            ) : status === 'in_progress' ? (
                              <span className="inline-flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                                عندك محاولة مفتوحة
                              </span>
                            ) : (
                              <span>لسه ما بدأتهوش</span>
                            )}
                          </span>
                        </span>
                        <span
                          className={
                            'shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-bold text-ivory ' +
                            (finished ? 'exam-cta-done' : status === 'in_progress' ? 'exam-cta-progress' : 'sand-sculpt')
                          }
                        >
                          {cta}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="num mt-4 text-[11px] text-muted">بنك الأسئلة: {questionBank?.n ?? 0} سؤال</p>
          </div>
          ) : null}
        </aside>
      </div>
      )}
    </div>
  );
}

function LessonRow({ lesson, accent }: { lesson: Lesson; accent: string }) {
  const completed = Boolean(lesson.completed_at);
  return (
    <li>
      <Link href={`/videos/${lesson.id}`} className="group flex items-center gap-3 py-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
          style={{ borderColor: completed ? `${accent}66` : 'rgba(137,147,155,0.3)', color: completed ? accent : '#89939B' }}
        >
          <PlayCircle className="h-4 w-4" strokeWidth={1.6} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] text-ivory group-hover:text-lime-deep dark:text-ivory dark:group-hover:text-lime-ink">{lesson.title}</span>
          <span className="num mt-0.5 block text-[10.5px] text-muted">
            {completed ? 'مكتملة' : lesson.position_seconds ? 'قيد المتابعة' : 'لم تبدأ'}
            {lesson.duration_seconds ? ` · ${formatDuration(lesson.duration_seconds)}` : ''}
          </span>
        </span>
        <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-ivory/20 transition-transform group-hover:-translate-x-0.5 dark:text-ivory/20" strokeWidth={1.8} />
      </Link>
    </li>
  );
}
