import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';
import { requireUser } from '../../../../lib/session';
import { one, q } from '../../../../lib/db';
import nextDynamic from 'next/dynamic';

const LectureStudio = nextDynamic(() => import('../../../../components/lecture-studio').then((m) => m.LectureStudio), {
  loading: () => <div className="sand mt-4 aspect-video rounded-[26px]" />,
});

export const dynamic = 'force-dynamic';

export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const user = await requireUser();

  const lesson = await one<{
    id: string;
    title: string;
    description: string | null;
    video_url: string | null;
    provider: string;
    subject_name: string;
    subject_slug: string;
    accent: string;
    duration_seconds: number | null;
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
    <div className="mx-auto max-w-[1240px]">
      <Link
        href={`/subjects/${lesson.subject_slug}`}
        className="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-ivory dark:hover:text-ivory"
      >
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> {lesson.subject_name}
      </Link>
      <div className="mt-5">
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
    </div>
  );
}
