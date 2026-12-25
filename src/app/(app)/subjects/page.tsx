import Link from 'next/link';
import { requireUser } from '../../../lib/session';
import { subjectsFor } from '../../../lib/queries';
import { PageHeader } from '../../../components/page-header';
import { SubjectIcon } from '../../../components/subject-icon';
import { BookOpen } from '../../../components/icons/BookOpen';
import { FileText } from '../../../components/icons/FileText';
import { ClipboardCheck } from '../../../components/icons/ClipboardCheck';
import {EmptyState} from '../../../components/ui';
import { HighlightText } from '../../../components/text/highlight-text';
import { EIGHT } from '../../../lib/features';

export const dynamic = 'force-dynamic';

export default async function SubjectsPage() {
  const user = await requireUser();
  const subjects = await subjectsFor(user.id);

  return (
    <div className="mx-auto max-w-[1160px]">
      <PageHeader
        eyebrow="مجموعة المواد"
        title="المواد الدراسية"
        description={<>كل مادة هي <HighlightText text="عالم مستقل" />: محاضراتها، ملخصاتها، واختباراتها في نفس المكان.</>}
      />

      {subjects.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="لا توجد مواد منشورة بعد"
            body="تُضاف المواد من لوحة الإدارة، وتظهر هنا بمجرد نشرها. لا توجد أسماء مواد مبدئية على المنصة."
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-2.5">
          {subjects.map((s, s_i) => {
            const total = Number(s.lessons);
            const materials = Number(s.materials);
            const doneFiles = Number((s as unknown as { files_done: string }).files_done ?? 0);
            const exams = Number(s.exams);
            const alignEnd = s_i % 2 === 1;
            return (
              <li key={s.id} className={`flex animate-rise ${alignEnd ? 'justify-end' : 'justify-start'}`} style={{ animationDelay: `${Math.min(140, s_i * 35)}ms` }}>
                <Link
                  data-kx-slot="subject"
                  href={`/subjects/${s.slug}`}
                  className="sand-card group relative flex h-[158px] w-[85%] flex-col overflow-hidden rounded-[30px] p-3.5 transition-transform duration-300 active:scale-[0.99]"
                >
                  <span className="flex items-start gap-2.5">
                    <span className="min-w-0 flex-1 break-words font-display text-[14.5px] font-black leading-[1.35] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">{s.name_ar}</span>
                    <span aria-hidden className="nav-solid grid h-[52px] w-[52px] shrink-0 place-items-center overflow-hidden rounded-[17px]">
                      <SubjectIcon name={s.icon} className="relative h-[25px] w-[25px]" strokeWidth={1.9} />
                    </span>
                  </span>
                  {EIGHT && materials > 0 ? (
                    <span className="mt-1.5 flex items-center gap-1.5">
                      <span className="h-[3px] w-[56px] shrink-0 overflow-hidden rounded-full bg-black/25">
                        <span className="block h-full rounded-full bg-white/70" style={{ width: `${Math.round((doneFiles / materials) * 100)}%` }} />
                      </span>
                      <span className="num text-[9px] font-semibold opacity-60">{doneFiles} من {materials} ملف</span>
                    </span>
                  ) : null}
                  <span className="mt-auto flex items-end gap-1.5">
                    <Tile icon="book" value={total} label="محاضرة" />
                    <Tile icon="file" value={materials} label="ملخص" />
                    <Tile icon="exam" value={exams} label="اختبار" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Tile({ icon, value, label }: { icon: 'book' | 'file' | 'exam'; value: number; label: string }) {
  const Icon = icon === 'book' ? BookOpen : icon === 'file' ? FileText : ClipboardCheck;
  return (
    <span className="flex flex-col items-center gap-1">
      <span className="nav-solid grid h-[40px] w-[40px] place-items-center overflow-hidden rounded-[14px]">
        <Icon className="relative h-[17px] w-[17px]" strokeWidth={2.1} />
      </span>
      <span className="num text-[9.5px] font-semibold leading-none opacity-70">
        {value > 0 ? `${value} ${label}` : label}
      </span>
    </span>
  );
}
