import { one, q } from './db';

export type SubjectRow = {
  id: string;
  name_ar: string;
  name_en: string | null;
  slug: string;
  accent: string;
  icon: string;
  description: string | null;
  intro: string | null;
  is_published: boolean;
  lessons: string;
  materials: string;
  exams: string;
  completed: string;
  files_done: string;
};

export async function studentOverview(userId: string) {
  const row = await one<{
    subjects: string;
    lessons: string;
    completed: string;
    materials: string;
    exams: string;
    attempts: string;
    avg: string | null;
    notes: string;
    materials_opened: string;
  }>(
    `select
       (select count(*) from commerce.subjects where is_published)::text as subjects,
       (select count(*) from commerce.lessons where is_published)::text as lessons,
       (select count(*) from commerce.lesson_progress lp
          join commerce.lessons l on l.id = lp.lesson_id
         where lp.user_id = $1 and lp.completed_at is not null)::text as completed,
       (select count(*) from commerce.materials where is_published)::text as materials,
       (select count(*) from commerce.exams where is_published)::text as exams,
       (select count(*) from commerce.attempts where user_id = $1 and status <> 'in_progress')::text as attempts,
       (select round(avg(score / nullif(max_score,0) * 100)) from commerce.attempts
         where user_id = $1 and status <> 'in_progress' and max_score > 0)::text as avg,
       (select count(*) from commerce.lesson_progress where user_id = $1 and notes is not null and length(notes) > 0)::text as notes,
       (select count(distinct mv.material_id) from commerce.material_views mv
          join commerce.materials m on m.id = mv.material_id and m.is_published
         where mv.user_id = $1)::text as materials_opened`,
    [userId],
  );
  return {
    subjects: Number(row?.subjects ?? 0),
    lessons: Number(row?.lessons ?? 0),
    completed: Number(row?.completed ?? 0),
    materials: Number(row?.materials ?? 0),
    exams: Number(row?.exams ?? 0),
    attempts: Number(row?.attempts ?? 0),
    avg: row?.avg === null || row?.avg === undefined ? null : Number(row.avg),
    notes: Number(row?.notes ?? 0),
    materialsOpened: Number(row?.materials_opened ?? 0),
  };
}

export async function continueWatching(userId: string) {
  return one<{
    lesson_id: string;
    title: string;
    subject_name: string;
    subject_slug: string;
    position_seconds: number;
    completed_at: string | null;
    accent: string;
  }>(
    `select l.id as lesson_id, l.title, s.name_ar as subject_name, s.slug as subject_slug,
            coalesce(lp.position_seconds,0) as position_seconds, lp.completed_at, s.accent
       from commerce.lesson_progress lp
       join commerce.lessons l on l.id = lp.lesson_id
       join commerce.subjects s on s.id = l.subject_id
      where lp.user_id = $1
      order by (lp.completed_at is null) desc, lp.updated_at desc
      limit 1`,
    [userId],
  );
}

export async function announcementsFeed(userId: string, limit = 4) {
  return q<{ id: string; title: string; body: string; pinned: boolean; publish_at: string; subject_name: string | null; has_image: boolean; image_url: string | null }>(
    `select a.id, a.title, a.body, a.pinned, a.publish_at, (a.image_data is not null) as has_image, a.image_url, s.name_ar as subject_name
       from commerce.announcements a
       left join commerce.subjects s on s.id = a.subject_id
      where a.publish_at <= now()
        and (a.audience = 'all' or a.subject_id is null or a.subject_id in (
          select id from commerce.subjects where is_published
        ))
      order by a.pinned desc, a.publish_at desc
      limit $1`,
    [limit],
  ).catch(() => []);
}

export async function subjectsFor(userId: string): Promise<SubjectRow[]> {
  return q<SubjectRow>(
    `select s.id, s.name_ar, s.name_en, s.slug, s.accent, s.icon, s.description, s.intro, s.is_published,
       (select count(*) from commerce.lessons l where l.subject_id = s.id and l.is_published)::text as lessons,
       (select count(*) from commerce.materials m where m.subject_id = s.id and m.is_published)::text as materials,
       (select count(*) from commerce.exams e where e.subject_id = s.id and e.is_published)::text as exams,
       (select count(*) from commerce.lesson_progress lp
          join commerce.lessons l2 on l2.id = lp.lesson_id
         where l2.subject_id = s.id and lp.user_id = $1 and lp.completed_at is not null)::text as completed,
       (select count(*) from commerce.material_done d
          join commerce.materials m2 on m2.id = d.material_id
         where m2.subject_id = s.id and d.user_id = $1)::text as files_done
     from commerce.subjects s
     where s.is_published
     order by s.sort_order asc, s.created_at asc`,
    [userId],
  );
}
