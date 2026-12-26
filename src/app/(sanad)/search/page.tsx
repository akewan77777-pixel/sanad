import Link from 'next/link';
import { ChevronLeft, Search } from 'lucide-react';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { formatBytes, formatDate } from '../../../lib/format';
import { SanadNav } from '../../../components/sanad-nav';
import { Empty, ListCard, Obj, Row, Screen } from '../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

/* البحث — presentation only. The same five queries over the same published
   content, the same `?q=` contract, the same limits, and the same idea that a
   word inside a question finds the exam it belongs to. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireUser();
  const { q: raw } = await searchParams;
  const term = (raw ?? '').trim().slice(0, 80);
  const like = term ? `%${term}%` : null;

  const [materials, lessons, exams, subjects, questions] = like
    ? await Promise.all([
        q<{ id: string; title: string; subject_name: string; byte_size: number; created_at: string }>(
          `select m.id, m.title, s.name_ar as subject_name, m.byte_size, m.created_at::text as created_at
             from commerce.materials m join commerce.subjects s on s.id = m.subject_id
            where m.is_published and (m.title ilike $1 or coalesce(m.description,'') ilike $1)
            order by m.created_at desc limit 12`,
          [like],
        ),
        q<{ id: string; title: string; subject_name: string; created_at: string }>(
          `select l.id, l.title, s.name_ar as subject_name, l.created_at::text as created_at
             from commerce.lessons l join commerce.subjects s on s.id = l.subject_id
            where l.is_published and l.title ilike $1
            order by l.created_at desc limit 8`,
          [like],
        ).catch(() => []),
        q<{ id: string; title: string; subject_name: string; duration_minutes: number | null }>(
          `select e.id, e.title, s.name_ar as subject_name, e.duration_minutes
             from commerce.exams e join commerce.subjects s on s.id = e.subject_id
            where e.is_published and e.title ilike $1
            order by e.created_at desc limit 8`,
          [like],
        ).catch(() => []),
        q<{ slug: string; name_ar: string }>(
          `select slug, name_ar from commerce.subjects where is_published and (name_ar ilike $1 or coalesce(name_en,'') ilike $1) limit 6`,
          [like],
        ),
        q<{ id: string; exam_id: string; prompt: string; exam_title: string; subject_name: string }>(
          `select qq.id, qq.exam_id, qq.prompt, e.title as exam_title, s.name_ar as subject_name
             from commerce.questions qq
             join commerce.exams e on e.id = qq.exam_id
             join commerce.subjects s on s.id = e.subject_id
            where e.is_published and qq.prompt ilike $1
            order by e.created_at desc, qq.sort_order asc limit 10`,
          [like],
        ).catch(() => []),
      ])
    : [[], [], [], [], []];

  const total = materials.length + lessons.length + exams.length + subjects.length + questions.length;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <form action="/search" method="get" className="ref-rise flex items-center" style={{ gap: 'var(--sp-3)' }}>
          <label className="flex flex-1 items-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--search-h)', background: '#000000', padding: '0 var(--sp-5)' }}>
            <Search size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'var(--search-ink)' }} />
            <input name="q" defaultValue={term} placeholder="ابحث في المواد والملخصات والاختبارات…" aria-label="ابحث"
              className="type-body flex-1 bg-transparent outline-none"
              style={{ color: '#FFFFFF', marginInlineStart: 'var(--sp-3)', caretColor: 'hsl(var(--accent))' }} />
          </label>
          <Link href="/home" className="type-caption shrink-0" style={{ color: 'hsl(var(--accent))' }}>إلغاء</Link>
        </form>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>البحث</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>
            {term ? `${new Intl.NumberFormat('ar-EG').format(total)} نتيجة` : ''}
          </span>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
          {!term ? (
            <Empty title="اكتب حاجة" body="اسم مادة، أو كلمة من ملخص، أو نص في سؤال — وهتلاقي مكانها." />
          ) : total === 0 ? (
            <Empty title={`مفيش نتيجة لـ «${term}»`} body="جرّب كلمة أقصر، أو اسم المادة نفسها." />
          ) : (
            <>
              {subjects.length > 0 && (
                <section>
                  <h2 className="type-heading" style={{ color: '#FFFFFF' }}>المواد</h2>
                  <div style={{ marginTop: 'var(--sp-2)' }}>
                    <ListCard>
                      {subjects.map((s, i) => (
                        <Row key={s.slug} first={i === 0} href={`/subjects/${s.slug}`} title={s.name_ar} meta="مادة" obj="open_book" />
                      ))}
                    </ListCard>
                  </div>
                </section>
              )}

              {materials.length > 0 && (
                <section style={{ marginTop: 'var(--section-gap)' }}>
                  <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الملخصات</h2>
                  <div style={{ marginTop: 'var(--sp-2)' }}>
                    <ListCard>
                      {materials.map((m, i) => (
                        <Row key={m.id} first={i === 0} href={`/library/${m.id}`} title={m.title} obj="memo"
                          meta={`${m.subject_name} · ${formatBytes(m.byte_size)} · ${formatDate(m.created_at)}`} />
                      ))}
                    </ListCard>
                  </div>
                </section>
              )}

              {lessons.length > 0 && (
                <section style={{ marginTop: 'var(--section-gap)' }}>
                  <h2 className="type-heading" style={{ color: '#FFFFFF' }}>المحاضرات</h2>
                  <div style={{ marginTop: 'var(--sp-2)' }}>
                    <ListCard>
                      {lessons.map((l, i) => (
                        <Row key={l.id} first={i === 0} href={`/videos/${l.id}`} title={l.title} obj="play_button" meta={l.subject_name} />
                      ))}
                    </ListCard>
                  </div>
                </section>
              )}

              {exams.length > 0 && (
                <section style={{ marginTop: 'var(--section-gap)' }}>
                  <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الاختبارات</h2>
                  <div style={{ marginTop: 'var(--sp-2)' }}>
                    <ListCard>
                      {exams.map((e, i) => (
                        <Row key={e.id} first={i === 0} href={`/exams/${e.id}`} title={e.title} obj="clipboard"
                          meta={[e.subject_name, e.duration_minutes ? `${e.duration_minutes} دقيقة` : null].filter(Boolean).join(' · ')} />
                      ))}
                    </ListCard>
                  </div>
                </section>
              )}

              {questions.length > 0 && (
                <section style={{ marginTop: 'var(--section-gap)' }}>
                  <h2 className="type-heading" style={{ color: '#FFFFFF' }}>أسئلة فيها الكلمة</h2>
                  <div style={{ marginTop: 'var(--sp-2)' }}>
                    <ListCard>
                      {questions.map((qq, i) => (
                        <Link key={qq.id} href={`/exams/${qq.exam_id}`} className="flex w-full items-center text-start"
                          style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)' }}>
                          <Obj name="clipboard" size="var(--row-obj)" />
                          <span className="min-w-0 flex-1">
                            <span className="type-body block" style={{ color: '#FFFFFF', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5 }}>
                              {qq.prompt}
                            </span>
                            <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>
                              {qq.subject_name} · {qq.exam_title}
                            </span>
                          </span>
                          <ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />
                        </Link>
                      ))}
                    </ListCard>
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
