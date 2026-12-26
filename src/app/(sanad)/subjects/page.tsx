import { requireUser } from '../../../lib/session';
import { subjectsFor } from '../../../lib/queries';
import { SanadNav } from '../../../components/sanad-nav';
import { SanadHeader } from '../../../components/sanad-header';
import { SanadSubjectSearch, type SubjectItem } from '../../../components/sanad/subject-search';

export const dynamic = 'force-dynamic';

/* المواد — presentation only. Same query as before (subjectsFor), same fields:
   name_ar, icon, lessons, materials, exams, files_done. The count line is the
   app's own numbers; a subject with nothing published says so instead of a zero
   that reads like a bug. */
export default async function SubjectsPage() {
  const user = await requireUser();
  const rows = await subjectsFor(user.id);

  const subjects: SubjectItem[] = rows.map((s) => ({
    slug: s.slug,
    name: s.name_ar,
    icon: s.icon,
    lectures: Number(s.lessons),
    materials: Number(s.materials),
    exams: Number(s.exams),
    doneFiles: Number((s as unknown as { files_done: string }).files_done ?? 0),
  }));

  const line = subjects.length === 0
    ? 'مفيش مواد منشورة لسه'
    : `${new Intl.NumberFormat('ar-EG').format(subjects.length)} مواد متاحة`;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden"
        style={{ padding: 'var(--row-gap) var(--page-margin) calc(var(--nav-h) + var(--sp-4))' }}>
        <div className="ref-rise"><SanadHeader line={line} /></div>

        {subjects.length === 0 ? (
          <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--section-gap)' }}>
            <h1 className="type-heading" style={{ color: '#FFFFFF' }}>المواد</h1>
            <div className="mt-[var(--sp-3)]" style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
              <p className="type-title" style={{ color: '#FFFFFF' }}>مفيش مواد منشورة لسه</p>
              <p className="type-caption mt-1.5" style={{ color: 'hsl(var(--muted-foreground))' }}>
                المواد بتتضاف من لوحة الإدارة، وتظهر هنا أول ما تتنشر. مفيش أسماء مبدئية على المنصة.
              </p>
            </div>
          </div>
        ) : (
          <SanadSubjectSearch subjects={subjects} />
        )}

        <SanadNav active="المواد" />
      </main>
    </div>
  );
}
