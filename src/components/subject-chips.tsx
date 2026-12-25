import Link from 'next/link';
import { cn } from '../lib/utils';

/** One tidy rail of subject filters: equal height, one row, current one lit. */
export function SubjectChips({
  subjects,
  active,
  basePath = '/library',
}: {
  subjects: { slug: string; name_ar: string }[];
  active?: string;
  basePath?: string;
}) {
  if (subjects.length === 0) return null;

  const chip = (on: boolean) =>
    cn(
      'inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-[14px] px-3.5 text-[11.5px] font-medium transition-colors duration-200',
      on
        ? 'bg-lime text-obsidian shadow-[0_10px_24px_-16px_rgba(44,72,233,0.95)]'
        : 'text-ivory/60 hover:bg-tint/[0.07] hover:text-ivory',
    );

  return (
    <div className="glass no-scrollbar mt-6 flex items-center gap-1 overflow-x-auto rounded-[20px] p-1.5">
      <Link href={basePath} className={chip(!active)} aria-current={!active ? 'page' : undefined}>
        الكل
      </Link>
      {subjects.map((s) => (
        <Link
          key={s.slug}
          href={`${basePath}?subject=${encodeURIComponent(s.slug)}`}
          className={chip(active === s.slug)}
          aria-current={active === s.slug ? 'page' : undefined}
        >
          {s.name_ar}
        </Link>
      ))}
    </div>
  );
}
