import { notFound } from 'next/navigation';
import { requireUser } from '../../../../lib/session';
import { one, q } from '../../../../lib/db';
import nextDynamic from 'next/dynamic';

const LectureStudio = nextDynamic(() => import('../../../../components/lecture-studio').then((m) => m.LectureStudio), {
  loading: () => <div className="skel" style={{ aspectRatio: '16 / 9', borderRadius: 'var(--r-tile)' }} />,
});
import { Back, Screen } from '../../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

/* المحاضرة — presentation only. The same three queries (the lesson, the subject's
   other lessons with completion, the student's position and notes) and the same
   LectureStudio component. Only the chrome above the player is new. */
export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const user = await requireUser();

  const lesson = await one<{
    id: string; title: string; description: string | null; video_url: string | null; provider: string;
    subject_name: string; subject_slug: string; accent: string; duration_seconds: number | null;
  }>(
    `select l.id, l.title, l.description, l.video_url, l.provider, l.duration_seconds, s.name_ar as subject_name, s.slug as subject_slug, s.accent
       from commerce.lessons l
       join commerce.subjects s on s.id = l.subject_id
      where l.id = $1 and l.is_published`,
    [lessonId],
  );
  if (!lesson) notFound();

  const [items, progress] = await Promise.all([
    q<{ id: string; title: string; unit_title: string | null; duration_seconds: number | null; completed: boolean }>(
      `select l.id, l.title, u.title as unit_title, l.duration_seconds, (lp.completed_at is not null) as completed
         from commerce.lessons l
         left join commerce.units u on u.id = l.unit_id
         left join commerce.lesson_progress lp on lp.lesson_id = l.id and lp.user_id = $2
        where l.subject_id = (select subject_id from commerce.lessons where id = $1) and l.is_published
        order by u.sort_order asc nulls first, l.sort_order asc, l.created_at asc`,
      [lessonId, user.id],
    ),
    one<{ position_seconds: number; watched_seconds: number }>(
      `select position_seconds, watched_seconds from commerce.lesson_progress where user_id = $1 and lesson_id = $2`,
      [user.id, lessonId],
    ),
  ]);

  const noteRows = await q<{ at_seconds: number; body: string }>(
    `select at_seconds, body from commerce.lesson_notes where user_id = $1 and lesson_id = $2 order by at_seconds asc`,
    [user.id, lessonId],
  );

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen bottom="none">
        <div className="ref-rise">
          <Back href={`/subjects/${lesson.subject_slug}`} title={lesson.title} sub={lesson.subject_name} />
        </div>

        {lesson.description && (
          <p className="type-caption mt-[var(--sp-3)]" style={{ color: 'rgba(255,255,255,.6)', lineHeight: 1.6 }}>
            {lesson.description}
          </p>
        )}

        <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-4)', paddingBottom: 'var(--sp-6)' }}>
          <LectureStudio
            lesson={{
              id: lesson.id,
              title: lesson.title,
              description: lesson.description,
              video_url: lesson.video_url,
              provider: lesson.provider,
              duration_seconds: lesson.duration_seconds,
            }}
            items={items.map((i) => ({ ...i, completed: Boolean(i.completed) }))}
            initialPosition={progress?.position_seconds ?? 0}
            initialWatched={progress?.watched_seconds ?? 0}
            initialNoteList={noteRows}
            accent={lesson.accent}
          />
        </div>
      </Screen>
    </div>
  );
}
