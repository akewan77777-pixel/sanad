import { BRAND, brandHost } from '@/lib/brand';
import { one } from '../../../lib/db';

export const dynamic = 'force-dynamic';

/**
 * صفحة تحقق عامة: اللي يمسح الـQR بيشوف الشهادة نفسها بقالبها، ومعاها سطر
 * إنها صحيحة وموثقة — من غير أي بيانات تانية عن الطالب.
 */
export default async function VerifyPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  // لينك غلط أو مقطوع: من غير الفحص ده الاستعلام بيرمي خطأ uuid ويطلع 500
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(attemptId);
  const row = isUuid ? await one<{
    student_name: string;
    exam_title: string;
    subject_name: string;
    score: string | null;
    max_score: string | null;
    pass_percent: number;
    submitted_at: string | null;
    status: string;
  }>(
    `select u.full_name as student_name, e.title as exam_title, s.name_ar as subject_name,
            a.score::text as score, a.max_score::text as max_score, e.pass_percent,
            a.submitted_at::text as submitted_at, a.status
       from commerce.attempts a
       join commerce.exams e on e.id = a.exam_id
       join commerce.subjects s on s.id = e.subject_id
       join commerce.users u on u.id = a.user_id
      where a.id = $1`,
    [attemptId],
  ) : null;

  const pct = row && row.max_score && Number(row.max_score) > 0
    ? Math.round((Number(row.score) / Number(row.max_score)) * 100)
    : 0;
  const valid = Boolean(row && row.status === 'graded' && pct >= (row.pass_percent ?? 50));
  const grade = pct >= 85 ? 'ممتاز' : pct >= 75 ? 'جيد جدًا' : pct >= 65 ? 'جيد' : pct >= 50 ? 'مقبول' : 'ضعيف';
  const date = row?.submitted_at
    ? new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date(row.submitted_at))
    : '';

  const congrat = row ? `نهنّئك بحرارة على نتيجتك وتفوّقك في «اختبار ${row.subject_name}»، مادة «${row.subject_name}».` : '';
  const nameSize = (row?.student_name.length ?? 0) > 18 ? 4.4 : (row?.student_name.length ?? 0) > 12 ? 5.2 : 6;
  const lineSize = congrat.length > 64 ? 2 : congrat.length > 52 ? 2.2 : 2.4;

  return (
    <main dir="rtl" className="grid min-h-[100svh] place-items-center bg-[#0E0E18] px-4 py-10">
      {valid && row ? (
        <div className="w-full max-w-[680px]">
          <article className="cert-canvas">
            <picture>
              <source srcSet="/textures/cert-template-plain.avif" type="image/avif" />
              <source srcSet="/textures/cert-template-plain.webp" type="image/webp" />
              <img aria-hidden src="/textures/cert-template-plain.png" alt="" className="cert-bg" loading="lazy" decoding="async" />
            </picture>
            <p className="cf-name" style={{ fontSize: `${nameSize}cqw` }}>{row.student_name}</p>
            <p className="cf-line" style={{ fontSize: `${lineSize}cqw` }}>{congrat}</p>
            <p className="cf-score">
              النتيجة: <b className="num">{pct}%</b> (تقدير: {grade})
            </p>
            <p className="cf-date num">{date}</p>
          </article>
          <p className="mt-5 text-center text-[12px] leading-6 text-ivory/50">
            شهادة صحيحة وموثقة · {brandHost}
          </p>
        </div>
      ) : (
        <div className="glass w-full max-w-[520px] rounded-[26px] p-7 text-center">
          <p className="font-display text-[17px] font-black text-ivory">مفيش شهادة صحيحة بالرقم ده</p>
          <p className="mt-2 text-[12.5px] leading-7 text-ivory/55">
            لو وصلك لينك ومش شغال، اطلب من صاحبه يبعته تاني من التطبيق.
          </p>
          <a href="/" className="mt-4 inline-block text-[12px] text-ivory/45">{brandHost}</a>
        </div>
      )}
    </main>
  );
}
