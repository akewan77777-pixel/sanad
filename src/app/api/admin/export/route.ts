import { NextRequest } from 'next/server';
import { q } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

function csv(rows: (string | number | boolean | null)[][]): string {
  const esc = (v: string | number | boolean | null) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

function stamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Excel-friendly exports: students, and every exam result. */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin' || user.admin_scope !== 'owner') return Response.json({ error: 'unauthorized' }, { status: 401 });

  const what = req.nextUrl.searchParams.get('what') ?? 'students';

  if (what === 'grades') {
    const rows = await q<{
      full_name: string;
      phone: string;
      exam_title: string;
      subject_name: string;
      score: string | null;
      max_score: string | null;
      status: string;
      submitted_at: string | null;
    }>(
      `select u.full_name, u.phone, e.title as exam_title, s.name_ar as subject_name,
              a.score::text as score, a.max_score::text as max_score, a.status,
              to_char(coalesce(a.submitted_at, a.started_at), 'YYYY-MM-DD HH24:MI') as submitted_at
         from commerce.attempts a
         join commerce.users u on u.id = a.user_id
         join commerce.exams e on e.id = a.exam_id
         join commerce.subjects s on s.id = e.subject_id
        order by coalesce(a.submitted_at, a.started_at) desc`,
    );
    const body = csv([
      ['الاسم', 'الهاتف', 'الاختبار', 'المادة', 'الدرجة', 'من', 'الحالة', 'التاريخ'],
      ...rows.map((r) => [r.full_name, r.phone, r.exam_title, r.subject_name, r.score, r.max_score, r.status, r.submitted_at]),
    ]);
    return new Response(body, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="kewex-grades-${stamp()}.csv"`,
        'cache-control': 'no-store',
      },
    });
  }

  const rows = await q<{
    full_name: string;
    phone: string;
    student_code: string | null;
    section: string | null;
    is_active: boolean;
    must_change_password: boolean;
    last_login_at: string | null;
    created_at: string;
    attempts: string;
  }>(
    `select u.full_name, u.phone, u.student_code, u.section, u.is_active, u.must_change_password,
            to_char(u.last_login_at, 'YYYY-MM-DD HH24:MI') as last_login_at,
            to_char(u.created_at, 'YYYY-MM-DD') as created_at,
            (select count(*) from commerce.attempts a where a.user_id = u.id and a.status <> 'in_progress')::text as attempts
       from commerce.users u
      where u.role = 'student'
      order by u.created_at asc`,
  );
  const body = csv([
    ['الاسم', 'الهاتف', 'كود الطالب', 'السكشن', 'الحالة', 'كلمة المرور', 'آخر دخول', 'عدد المحاولات', 'تاريخ الإضافة'],
    ...rows.map((r) => [
      r.full_name,
      r.phone,
      r.student_code,
      r.section,
      r.is_active ? 'نشط' : 'معطّل',
      r.must_change_password ? 'مؤقتة' : 'غيّرها',
      r.last_login_at,
      r.attempts,
      r.created_at,
    ]),
  ]);
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="kewex-students-${stamp()}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
