import Link from 'next/link';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { formatBytes, formatDate } from '../../../lib/format';
import { Search } from '../../../components/icons/Search';
import { FileText } from '../../../components/icons/FileText';
import { PlayCircle } from '../../../components/icons/PlayCircle';
import { ClipboardCheck } from '../../../components/icons/ClipboardCheck';
import { LayoutGrid } from '../../../components/icons/LayoutGrid';

export const dynamic = 'force-dynamic';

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
        // a word inside a question should find the exam it belongs to, not just exam titles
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

  const row = (href: string, title: string, meta: string, Icon: typeof FileText) => (
    <li key={href} className="glass flex items-center gap-3 rounded-[20px] px-3.5 py-3">
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[13px] bg-tint/[0.08] text-ivory/70">
          <Icon className="h-4 w-4" strokeWidth={1.6} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] text-ivory">{title}</span>
          <span className="num mt-0.5 block truncate text-[10px] text-ivory/35">{meta}</span>
        </span>
      </Link>
    </li>
  );

  return (
    <div className="mx-auto max-w-[760px]">
      <p className="eyebrow text-[10.5px] text-lime-ink">دور في كل حاجة</p>
      <h1 className="heading-glow mt-1 font-display text-[26px] font-black text-ivory">بحث</h1>

      <form method="get" className="mt-5 flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory/35" strokeWidth={1.8} />
          <input
            name="q"
            defaultValue={term}
            autoFocus
            placeholder="اسم ملخص، محاضرة، اختبار، أو مادة"
            aria-label="ابحث"
            className="h-12 w-full rounded-2xl bg-tint/[0.06] pe-11 ps-4 text-[13px] text-ivory placeholder:text-ivory/35 focus:bg-tint/[0.09] focus:outline-none"
          />
        </div>
        <button type="submit" className="h-12 shrink-0 rounded-full bg-lime px-5 text-[12.5px] font-bold text-obsidian">
          بحث
        </button>
      </form>

      {!term ? (
        <p className="mt-6 text-[12.5px] leading-8 text-soft">اكتب كلمة واحدة من اسم اللي بتدور عليه.</p>
      ) : total === 0 ? (
        <p className="mt-6 text-[12.5px] leading-8 text-soft">مفيش حاجة اسمها «{term}». جرّب كلمة أقصر.</p>
      ) : (
        <div className="cv-auto mt-6 space-y-6">
          {subjects.length > 0 ? (
            <section>
              <h2 className="mb-2 text-[11px] text-ivory/40">المواد</h2>
              <ul className="space-y-2">
                {subjects.map((s) => row(`/subjects/${s.slug}`, s.name_ar, 'مادة', LayoutGrid))}
              </ul>
            </section>
          ) : null}

          {materials.length > 0 ? (
            <section>
              <h2 className="mb-2 text-[11px] text-ivory/40">الملخصات</h2>
              <ul className="space-y-2">
                {materials.map((m) =>
                  row(`/library/${m.id}`, m.title, `${m.subject_name} · ${formatBytes(m.byte_size)} · ${formatDate(m.created_at)}`, FileText),
                )}
              </ul>
            </section>
          ) : null}

          {lessons.length > 0 ? (
            <section>
              <h2 className="mb-2 text-[11px] text-ivory/40">المحاضرات</h2>
              <ul className="space-y-2">
                {lessons.map((l) => row(`/videos/${l.id}`, l.title, `${l.subject_name} · ${formatDate(l.created_at)}`, PlayCircle))}
              </ul>
            </section>
          ) : null}

          {questions.length > 0 ? (
            <section>
              <h2 className="mb-2 text-[11px] text-ivory/40">جوه أسئلة الاختبارات</h2>
              <ul className="space-y-2">
                {questions.map((qq) =>
                  row(
                    `/exams/${qq.exam_id}`,
                    qq.prompt.length > 90 ? `${qq.prompt.slice(0, 90)}…` : qq.prompt,
                    `${qq.exam_title} · ${qq.subject_name} · سؤال`,
                    Search,
                  ),
                )}
              </ul>
            </section>
          ) : null}

          {exams.length > 0 ? (
            <section>
              <h2 className="mb-2 text-[11px] text-ivory/40">الاختبارات</h2>
              <ul className="space-y-2">
                {exams.map((e) =>
                  row(`/exams/${e.id}`, e.title, `${e.subject_name}${e.duration_minutes ? ` · ${e.duration_minutes} دقيقة` : ''}`, ClipboardCheck),
                )}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
