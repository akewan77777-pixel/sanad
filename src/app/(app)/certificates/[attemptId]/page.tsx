import { BRAND } from '@/lib/brand';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { requireUser } from '../../../../lib/session';
import { one } from '../../../../lib/db';
import { CertificateActions } from '../../../../components/certificate-actions';

export const dynamic = 'force-dynamic';

type Row = {
  id: string;
  score: string | null;
  max_score: string | null;
  submitted_at: string | null;
  status: string;
  exam_title: string;
  pass_percent: number;
  subject_name: string;
  student_name: string;
};

/**
 * الشهادة قالب أحمد المرجعي نفسه كصورة (الإطار، الختم، اللوجو، التوقيع، الورق)
 * وبنحط فوقه الحقول اللي بتتغير بس: الاسم، المادة، النتيجة والتقدير، التاريخ، الـQR.
 */
export default async function CertificatePage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const user = await requireUser();

  // لينك غلط أو مقطوع: من غير الفحص ده الاستعلام بيرمي خطأ uuid ويطلع 500
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(attemptId);
  const row = isUuid ? await one<Row>(
    `select a.id, a.score::text as score, a.max_score::text as max_score, a.submitted_at::text as submitted_at, a.status,
            e.title as exam_title, e.pass_percent, s.name_ar as subject_name, u.full_name as student_name
       from commerce.attempts a
       join commerce.exams e on e.id = a.exam_id
       join commerce.subjects s on s.id = e.subject_id
       join commerce.users u on u.id = a.user_id
      where a.id = $1 and a.user_id = $2`,
    [attemptId, user.id],
  ) : null;

  if (!row) notFound();

  const pct = row.max_score && Number(row.max_score) > 0 ? Math.round((Number(row.score) / Number(row.max_score)) * 100) : 0;
  const passed = row.status === 'graded' && pct >= (row.pass_percent ?? 50);
  const date = row.submitted_at
    ? new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date(row.submitted_at))
    : '';

  const grade = pct >= 85 ? 'ممتاز' : pct >= 75 ? 'جيد جدًا' : pct >= 65 ? 'جيد' : pct >= 50 ? 'مقبول' : 'ضعيف';
  const verifyUrl = `${BRAND.siteUrl}/verify/${attemptId}`;
  const qrSvg = await QRCode.toString(verifyUrl, {
    type: 'svg',
    margin: 0,
    color: { dark: '#241a10', light: '#0000' },
    errorCorrectionLevel: 'M',
  }).catch(() => '');

  const congrat = `نهنّئك بحرارة على نتيجتك وتفوّقك في «اختبار ${row.subject_name}»، مادة «${row.subject_name}».`;
  const nameSize = row.student_name.length > 18 ? 4.4 : row.student_name.length > 12 ? 5.2 : 6;
  const lineSize = congrat.length > 64 ? 2 : congrat.length > 52 ? 2.2 : 2.4;

  return (
    <div className="mx-auto w-full max-w-[760px]">

      {!passed ? (
        <div className="glass mt-6 rounded-[26px] p-6 text-center">
          <p className="font-display text-[18px] font-black text-ivory">الشهادة بتطلع بعد النجاح</p>
          <p className="mt-2 text-[12.5px] leading-7 text-ivory/55">
            نتيجتك في «{row.exam_title}» {pct}% — النجاح من {row.pass_percent}%. ذاكر تاني وجرّب، وأول ما تنجح الشهادة هتفتح لك.
          </p>
        </div>
      ) : (
        <>
          <div className="cert-stage mt-6">
            <article className="cert-canvas">
              <picture>
                <source srcSet="/textures/cert-template.avif" type="image/avif" />
                <source srcSet="/textures/cert-template.webp" type="image/webp" />
                <img aria-hidden src="/textures/cert-template.png" alt="" className="cert-bg" loading="lazy" decoding="async" />
              </picture>
              <p className="cf-name" style={{ fontSize: `${nameSize}cqw` }}>{row.student_name}</p>
              <p className="cf-line" style={{ fontSize: `${lineSize}cqw` }}>{congrat}</p>
              <p className="cf-score">
                النتيجة: <b className="num">{pct}%</b> (تقدير: {grade})
              </p>
              <p className="cf-date num">{date}</p>
              {qrSvg ? <span className="cf-qr" dangerouslySetInnerHTML={{ __html: qrSvg }} /> : null}
            </article>
          </div>

          <CertificateActions student={row.student_name} subject={row.subject_name} pct={pct} grade={grade} date={date} />
        </>
      )}
    </div>
  );
}
