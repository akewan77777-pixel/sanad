import { NextResponse } from 'next/server';
import { isDisposableEmail, normalizeEmail, requestCode } from '../../../../../lib/email-otp';
import { one } from '../../../../../lib/db';

/** Step 1 of email signup/login: send a one-time code. Creates no account yet. */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const email = normalizeEmail(String(body.email ?? ''));
  const name = String(body.name ?? '').trim().slice(0, 80);

  if (!email) return NextResponse.json({ error: 'اكتب إيميل صحيح' }, { status: 400 });
  if (isDisposableEmail(email)) {
    return NextResponse.json({ error: 'استخدم إيميلك الحقيقي — الإيميلات المؤقتة مش مقبولة.' }, { status: 400 });
  }
  // A name is only needed when the account does not exist yet. Someone signing
  // back in with an email account types the email alone and gets a code.
  let finalName = name;
  if (finalName.length < 3) {
    const existing = await one<{ full_name: string | null }>(
      `select full_name from commerce.users where lower(email) = lower($1) limit 1`,
      [email],
    );
    if (!existing) {
      return NextResponse.json({ error: 'اكتب اسمك بالكامل زي ما هو في الكلية' }, { status: 400 });
    }
    finalName = existing.full_name?.trim() || 'طالب';
  }

  const result = await requestCode(email, finalName, ip);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 429 });
  return NextResponse.json({ ok: true, sent: true });
}
