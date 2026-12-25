import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../../../lib/session';
import { one } from '../../../../../lib/db';
import { slugVariants } from '../../../../../lib/slug';
import { getExplain } from '../../../../../lib/explain';
import { ExplainReader } from '../../../../../components/explain-reader';
import { ArrowLeft } from '../../../../../components/icons/ArrowLeft';

export const dynamic = 'force-dynamic';

export default async function ExplainPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const slug = slugVariants(rawSlug);
  await requireUser();

  const subject = await one<{ id: string; slug: string; name_ar: string; accent: string | null }>(
    `select id, slug, name_ar, accent from commerce.subjects where slug = any($1::text[]) limit 1`,
    [slug],
  );
  if (!subject) notFound();

  const book = await getExplain(subject.id);

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link href={`/subjects/${subject.slug}`} className="inline-flex items-center gap-1.5 text-[11.5px] text-muted transition-colors hover:text-ivory">
          <ArrowLeft className="h-3.5 w-3.5" />
          {subject.name_ar}
        </Link>
        <span className="text-[10.5px] tracking-[0.18em] text-lime-ink/70">الشرح</span>
      </div>

      {!book ? (
        <div className="glass rounded-[26px] p-6 text-center">
          <p className="font-display text-[17px] font-medium text-ivory">الشرح لسه ما نزلش للمادة دي</p>
          <p className="mx-auto mt-2 max-w-[46ch] text-[12px] leading-7 text-soft">
            لما الإدارة ترفع ملف الشرح، هتلاقي هنا كل فصل وأفكاره مشروحة بالتفصيل.
          </p>
        </div>
      ) : (
        <ExplainReader subjectId={subject.id} bookName={book.name} ideas={book.ideas} />
      )}
    </div>
  );
}
