import { exec, one } from '../../../lib/db';

/**
 * مراقبة الأخطاء بنفسنا بدل Sentry: سطر واحد في المتصفح بيبعت نص الخطأ
 * والصفحة ونوع المتصفح، وبنخزنه في الداتابيز ونشوفه في لوحة الأدمن.
 * مفيش مكتبة، مفيش بيانات شخصية، وأقصى ٣٠٠ حرف للرسالة.
 */
/**
 * أكواد React المضغوطة بتوصل زي «Minified React error #418» وحدها مش مفهومة.
 * الجدول ده بيفك أشهر الأكواد لنص مفهوم قبل ما يتخزن.
 */
const REACT_CODES: Record<string, string> = {
  '418': 'تعارض بين HTML اللي جه من السيرفر واللي رسمه المتصفح (hydration mismatch)',
  '419': 'فشل تحميل حزمة (chunk) من السيرفر بعد النشر',
  '421': 'خطأ في التوجيه — الصفحة اتغلقت قبل ما تخلص',
  '422': 'خطأ في حالة المكوّن أثناء الترطيب',
  '423': 'خطأ في مورد (Suspense) أثناء الترطيب',
  '425': 'تعارض نصي بين السيرفر والمتصفح (نص أو رقم بيتغير)',
  '426': 'فشل تحميل خط أو مورد مطلوب للترطيب',
  '301': 'حالة غير صحيحة في مكوّن',
  '310': 'مكوّن مش مسموح يترسم في المكان ده',
};

function humanize(message: string) {
  const m = message.match(/Minified React error #(\d+)/i);
  if (!m) return message;
  const hint = REACT_CODES[m[1]];
  return hint ? `${message} → ${hint}` : message;
}

export async function POST(request: Request) {
  let body: { m?: unknown; p?: unknown; u?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 204 });
  }

  const message = humanize(String(body.m ?? '').slice(0, 300).trim());
  if (message.length < 3) return new Response(null, { status: 204 });
  const path = String(body.p ?? '').slice(0, 200) || null;
  const ua = String(body.u ?? '').slice(0, 160) || null;

  try {
    // نفس الخطأ على نفس الصفحة في الدقيقة: مرة واحدة بس
    const dup = await one<{ id: string }>(
      `select id from commerce.client_errors
        where message = $1 and coalesce(path,'') = coalesce($2,'')
          and created_at > now() - interval '60 seconds' limit 1`,
      [message, path],
    );
    if (!dup) {
      await exec(`insert into commerce.client_errors (message, path, user_agent) values ($1,$2,$3)`, [message, path, ua]);
    }
  } catch {
    /* المراقبة ما تكسرش الصفحة */
  }
  return new Response(null, { status: 204 });
}
