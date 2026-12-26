import { notFound } from 'next/navigation';
import { one } from '../../../../../lib/db';
import { requireAdmin } from '../../../../../lib/session';
import { SanadImportQuestions } from '../../../../../components/sanad/import-questions';

export const dynamic = 'force-dynamic';

/**
 * Where questions come in for one exam: a file, or one at a time by hand.
 * It sits inside the exam it feeds, so nothing is ever imported into a vacuum.
 */
export default async function ImportQuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const exam = await one<{ id: string; title: string; subject: string }>(
    `select e.id, e.title, s.name_ar as subject
       from commerce.exams e join commerce.subjects s on s.id = e.subject_id
      where e.id = $1`,
    [id],
  );
  if (!exam) notFound();
  return <SanadImportQuestions examId={exam.id} />;
}
