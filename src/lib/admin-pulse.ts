import { q } from './db';

/**
 * The four questions the dashboard has to answer, asked of the database.
 *
 * 1. When do students actually study?
 * 2. Which subject is falling behind, and by how many days?
 * 3. Which published lectures has nobody opened?
 * 4. What is waiting on a human to grade it?
 *
 * Test accounts are excluded everywhere: a number that counts the owner's own
 * test rows is a number he cannot trust.
 */

export type HourBucket = { hour: number; n: number };

export type SubjectLag = {
  id: string;
  name: string;
  materials: number;
  lessons: number;
  exams: number;
  readers: number;
  lastActivity: string | null;
  lagDays: number | null;
};

export type NeverOpened = { id: string; title: string; subject: string; createdAt: string };

export type AdminPulse = {
  hours: HourBucket[];
  activityTotal: number;
  peakHour: number | null;
  subjects: SubjectLag[];
  neverOpened: NeverOpened[];
  neverOpenedTotal: number;
  ungraded: number;
  oldestUngraded: string | null;
};

const WINDOW_DAYS = 14;

export async function getAdminPulse(): Promise<AdminPulse> {
  const [hours, subjects, neverOpened, neverOpenedTotal, ungraded] = await Promise.all([
    q<{ hour: number; n: number }>(
      `with ev as (
         select extract(hour from (t.started_at at time zone 'Africa/Cairo')) as h
           from commerce.attempts t join commerce.users u on u.id = t.user_id
          where coalesce(u.is_test, false) = false and t.started_at > now() - ($1 || ' days')::interval
         union all
         select extract(hour from (lp.updated_at at time zone 'Africa/Cairo'))
           from commerce.lesson_progress lp join commerce.users u on u.id = lp.user_id
          where coalesce(u.is_test, false) = false and lp.updated_at > now() - ($1 || ' days')::interval
         union all
         select extract(hour from (mv.updated_at at time zone 'Africa/Cairo'))
           from commerce.material_views mv join commerce.users u on u.id = mv.user_id
          where coalesce(u.is_test, false) = false and mv.updated_at > now() - ($1 || ' days')::interval
       )
       select h::int as hour, count(*)::int as n from ev group by 1 order by 1`,
      [String(WINDOW_DAYS)],
    ),
    q<{
      id: string;
      name: string;
      materials: number;
      lessons: number;
      exams: number;
      readers: number;
      last_activity: string | null;
    }>(
      `select s.id, s.name_ar as name,
              (select count(*) from commerce.materials m where m.subject_id = s.id and m.is_published)::int as materials,
              (select count(*) from commerce.lessons l where l.subject_id = s.id and l.is_published)::int as lessons,
              (select count(*) from commerce.exams e where e.subject_id = s.id and e.is_published)::int as exams,
              (select count(distinct mv.user_id) from commerce.material_views mv
                 join commerce.materials m on m.id = mv.material_id
                 join commerce.users u on u.id = mv.user_id
                where m.subject_id = s.id and coalesce(u.is_test, false) = false)::int as readers,
              greatest(
                (select max(mv.updated_at) from commerce.material_views mv join commerce.materials m on m.id = mv.material_id where m.subject_id = s.id),
                (select max(lp.updated_at) from commerce.lesson_progress lp join commerce.lessons l on l.id = lp.lesson_id where l.subject_id = s.id),
                (select max(t.started_at) from commerce.attempts t join commerce.exams e on e.id = t.exam_id where e.subject_id = s.id)
              )::text as last_activity
         from commerce.subjects s
        order by s.sort_order nulls last, s.name_ar`,
    ),
    q<{ id: string; title: string; subject: string; created_at: string }>(
      `select l.id, l.title, s.name_ar as subject, l.created_at::text as created_at
         from commerce.lessons l join commerce.subjects s on s.id = l.subject_id
        where l.is_published
          and not exists (
            select 1 from commerce.lesson_progress p join commerce.users u on u.id = p.user_id
             where p.lesson_id = l.id and coalesce(u.is_test, false) = false
          )
        order by l.created_at desc
        limit 6`,
    ),
    q<{ n: number }>(
      `select count(*)::int as n
         from commerce.lessons l
        where l.is_published
          and not exists (
            select 1 from commerce.lesson_progress p join commerce.users u on u.id = p.user_id
             where p.lesson_id = l.id and coalesce(u.is_test, false) = false
          )`,
    ),
    q<{ n: number; oldest: string | null }>(
      `select count(*)::int as n, min(t.submitted_at)::text as oldest
         from commerce.answers a
         join commerce.questions q on q.id = a.question_id
         join commerce.attempts t on t.id = a.attempt_id
         join commerce.users u on u.id = t.user_id
        where q.kind in ('essay', 'explain')
          and a.points_awarded is null
          and t.submitted_at is not null
          and coalesce(u.is_test, false) = false`,
    ),
  ]);

  const activityTotal = hours.reduce((sum, h) => sum + Number(h.n), 0);
  const peak = hours.reduce<HourBucket | null>((best, h) => (best === null || h.n > best.n ? h : best), null);
  const now = Date.now();

  return {
    hours,
    activityTotal,
    peakHour: peak && peak.n > 0 ? peak.hour : null,
    subjects: subjects.map((s) => {
      const last = s.last_activity ? Date.parse(s.last_activity) : null;
      return {
        id: s.id,
        name: s.name,
        materials: s.materials,
        lessons: s.lessons,
        exams: s.exams,
        readers: s.readers,
        lastActivity: s.last_activity,
        lagDays: last ? Math.floor((now - last) / 86_400_000) : null,
      };
    }),
    neverOpened: neverOpened.map((l) => ({ id: l.id, title: l.title, subject: l.subject, createdAt: l.created_at })),
    neverOpenedTotal: Number(neverOpenedTotal[0]?.n ?? 0),
    ungraded: Number(ungraded[0]?.n ?? 0),
    oldestUngraded: ungraded[0]?.oldest ?? null,
  };
}
