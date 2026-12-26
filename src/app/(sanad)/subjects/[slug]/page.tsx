import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, PlayCircle } from 'lucide-react';
import { requireUser } from '../../../../lib/session';
import { one, q } from '../../../../lib/db';
import { slugVariants } from '../../../../lib/slug';
import { formatDuration, percent } from '../../../../lib/format';
import { SHARE_CARD } from '../../../../lib/features';
import { LectureUpload } from '../../../../components/lecture-upload';
import { isAiEnabled } from '../../../../lib/settings';
import { SanadNav } from '../../../../components/sanad-nav';
import { Back, Empty, ListCard, Obj, Row, Screen } from '../../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

type Subject = { id: string; slug: string; name_ar: string; name_en: string | null; description: string | null; intro: string | null; accent: string; icon: string };
type Lesson = { id: string; title: string; unit_id: string | null; duration_seconds: number | null; completed_at: string | null; position_seconds: number | null };

/* المادة — presentation only. The same five queries, the same fields, the same
   conditions: explain link, the quiz/share card behind SHARE_CARD, the uploader
   for an admin with AI on, units with their lessons, summaries, exams with the
   student's own attempt state. */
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

  const byUnit = (unitId: string | null) => lessons.filter((l) => l.unit_id === unitId);
  const loose = byUnit(null);

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise">
          <Back href="/subjects" title={subject.name_ar} sub={subject.name_en ?? 'المادة'} />
        </div>

        <div className="ref-rise ref-rise-2 flex items-start" style={{ marginTop: 'var(--sp-5)', gap: 'var(--sp-4)' }}>
          <Obj name={subject.icon} size="calc(var(--object) * 1.4)" />
          <div className="min-w-0 flex-1">
            <h1 className="type-title" style={{ color: '#FFFFFF' }}>{subject.name_ar}</h1>
            {(subject.description || subject.intro) && (
              <p className="type-caption mt-1.5" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.6 }}>
                {subject.description ?? subject.intro}
              </p>
            )}
          </div>
        </div>

        {/* progress: one hairline and the count that made it */}
        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-5)' }}>
          <div className="flex items-baseline justify-between">
            <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>خلصت من المادة</span>
            <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>
              <span className="sanad-fig" style={{ color: '#FFFFFF' }}>{pct}</span>٪
            </span>
          </div>
          <div className="mt-[var(--sp-2)] overflow-hidden" style={{ height: 'var(--sp-1)', borderRadius: 'var(--r-pill)', background: 'rgba(255,255,255,.08)' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'hsl(var(--accent))' }} />
          </div>
          <div className="mt-[var(--sp-3)] flex" style={{ gap: 'var(--sp-2)' }}>
            <Link href={`/subjects/${encodeURIComponent(subject.slug)}/explain`}
              className="type-caption flex items-center justify-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--sp-8)', paddingInline: 'var(--sp-4)', background: 'var(--card-fill)', color: '#FFFFFF' }}>
              الشرح
            </Link>
            {SHARE_CARD && (
              <Link href={`/subjects/${encodeURIComponent(subject.slug)}/quiz`}
                className="type-caption flex items-center justify-center rounded-[var(--r-pill)]"
                style={{ height: 'var(--sp-8)', paddingInline: 'var(--sp-4)', background: 'hsl(var(--accent))', color: '#FFFFFF', fontWeight: 700 }}>
                كويز سريع
              </Link>
            )}
          </div>
          {aiEnabled && <div style={{ marginTop: 'var(--sp-3)' }}><LectureUpload subjectId={subject.id} /></div>}
        </div>

        {!hasContent ? (
          <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
            <Empty title="المادة لسه فاضية" body="مفيش محاضرات ولا ملخصات ولا اختبارات منشورة فيها لحد دلوقتي." />
          </div>
        ) : (
          <>
            {lessons.length > 0 && (
              <section className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>المنهج</h2>
                <div style={{ marginTop: 'var(--sp-3)' }}>
                  <ListCard>
                    {[...units.flatMap((u) => byUnit(u.id)), ...loose].map((l, i) => (
                      <Row key={l.id} first={i === 0} href={`/videos/${l.id}`}
                        icon={<PlayCircle size={17} strokeWidth={2} />}
                        title={l.title}
                        meta={[
                          l.duration_seconds ? formatDuration(l.duration_seconds) : null,
                          l.completed_at ? 'خلصتها' : l.position_seconds ? 'وقفت في النص' : null,
                        ].filter(Boolean).join(' · ') || 'لسه ما اتفرجتش عليها'}
                        trailing={l.completed_at
                          ? <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(63,209,107,.14)', color: '#7BE39B' }}>خلصت</span>
                          : <ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />} />
                    ))}
                  </ListCard>
                </div>
              </section>
            )}

            {materials.length > 0 && (
              <section style={{ marginTop: 'var(--section-gap)' }}>
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الملخصات</h2>
                <div style={{ marginTop: 'var(--sp-3)' }}>
                  <ListCard>
                    {materials.map((m, i) => (
                      <Row key={m.id} obj="memo" first={i === 0} href={`/library/${m.id}`} title={m.title}
                        meta={[m.page_count ? `${m.page_count} صفحة` : null, m.done ? 'قريته' : null].filter(Boolean).join(' · ') || 'PDF'}
                        trailing={m.done
                          ? <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(63,209,107,.14)', color: '#7BE39B' }}>قريته</span>
                          : <ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />} />
                    ))}
                  </ListCard>
                </div>
              </section>
            )}

            {exams.length > 0 && (
              <section style={{ marginTop: 'var(--section-gap)' }}>
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الاختبارات</h2>
                <div style={{ marginTop: 'var(--sp-3)' }}>
                  <ListCard>
                    {exams.map((e, i) => {
                      const score = e.attempt_score && e.attempt_max ? `${Number(e.attempt_score)} / ${Number(e.attempt_max)}` : null;
                      return (
                        <Row key={e.id} obj="clipboard" first={i === 0} href={`/exams/${e.id}`} title={e.title}
                          meta={[`${e.questions} سؤال`, e.duration_minutes ? `${e.duration_minutes} دقيقة` : null].filter(Boolean).join(' · ')}
                          trailing={score
                            ? <span className="sanad-fig type-body shrink-0" style={{ color: '#FFFFFF' }}>{score}</span>
                            : e.attempt_status === 'in_progress'
                              ? <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(245,179,42,.16)', color: '#F5C462' }}>شغال</span>
                              : <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>ابدأ</span>} />
                      );
                    })}
                  </ListCard>
                </div>
              </section>
            )}
          </>
        )}

        <p className="type-micro mt-[var(--sp-5)] text-center" style={{ color: 'rgba(255,255,255,.32)' }}>
          {Number(questionBank?.n ?? 0) > 0 ? `بنك الأسئلة فيه ${questionBank?.n} سؤال` : 'بنك الأسئلة لسه فاضي'}
        </p>

        <SanadNav active="المواد" />
      </Screen>
    </div>
  );
}
