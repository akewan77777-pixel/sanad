import { randomInt } from 'node:crypto';
import { exec, one } from './db';
import { sha256 } from './auth';
import { sendEmail } from './email';
import { otpEmail } from './email-templates';

const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 30;
const PER_HOUR_LIMIT = 5;
// Per-network ceilings: one address can only ask five times an hour, but without
// these someone could walk a list of addresses from one machine and burn the mail
// quota (and the student list) before anyone notices.
const PER_IP_HOUR = 8;
const PER_IP_DAY = 20;
const GLOBAL_HOUR = 150;
// Brevo's free plan allows 300 messages a day. Stop below it, with a message that
// says why, instead of letting every signup fail with a generic error at midnight.
const GLOBAL_DAY = 250;
export const PER_IP_SIGNUPS_DAY = 10;

export function normalizeEmail(raw: string): string | null {
  const email = String(raw ?? '').trim().toLowerCase();
  if (email.length < 6 || email.length > 160) return null;
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return null;
  return email;
}

/**
 * Disposable inboxes: the laziest fake signups use these. A short list, no
 * dependency, matched on the domain and its subdomains.
 */
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com','guerrillamail.com','guerrillamail.info','guerrillamailblock.com','sharklasers.com',
  'grr.la','pokemail.net','spam4.me','spam.la','10minutemail.com','10minutemail.net','tempmail.com',
  'tempmail.net','temp-mail.org','temp-mail.io','throwawaymail.com','yopmail.com','yopmail.fr',
  'getnada.com','nada.email','dispostable.com','trashmail.com','maildrop.cc','fakeinbox.com',
  'mailnesia.com','tempr.email','discard.email','emailondeck.com','moakt.com','mytemp.email',
  'tempinbox.com','burnermail.io','inboxkitten.com','mailcatch.com','mailsac.com','mail-temp.com',
  'tmpmail.net','tmpmail.org','1secmail.com','1secmail.net','1secmail.org','vjuum.com','laoeq.com',
]);

export function isDisposableEmail(email: string): boolean {
  const domain = email.split('@')[1] ?? '';
  if (!domain) return true;
  if (DISPOSABLE_DOMAINS.has(domain)) return true;
  const parts = domain.split('.');
  for (let i = 1; i < parts.length - 1; i += 1) {
    if (DISPOSABLE_DOMAINS.has(parts.slice(i).join('.'))) return true;
  }
  return false;
}

function pepper(): string {
  const value = process.env.OTP_PEPPER;
  if (!value || value.length < 16) {
    // Fail closed: without the secret, a code hash is guessable, so send nothing.
    throw new Error('OTP_PEPPER is not configured');
  }
  return value;
}

const hashCode = (email: string, code: string) => sha256(`${email}:${code}:${pepper()}`);

export type RequestResult = { ok: true } | { ok: false; error: string };

/** Send a fresh code. Creates nothing: the account is made when the code is verified. */
export async function requestCode(email: string, fullName: string, ip: string | null): Promise<RequestResult> {
  const recent = await one<{ too_soon: boolean; per_hour: string }>(
    `select
       bool_or(created_at > now() - ($2 || ' seconds')::interval) as too_soon,
       count(*) filter (where created_at > now() - interval '1 hour')::text as per_hour
     from commerce.email_otps where email = $1`,
    [email, String(RESEND_COOLDOWN_SECONDS)],
  );
  if (recent?.too_soon) return { ok: false, error: 'استنى شوية قبل ما تطلب كود تاني.' };
  if (Number(recent?.per_hour ?? 0) >= PER_HOUR_LIMIT) {
    return { ok: false, error: 'طلبت كود كتير. جرّب تاني بعد ساعة.' };
  }

  if (ip) {
    const net = await one<{ hour: string; day: string }>(
      `select count(*) filter (where created_at > now() - interval '1 hour')::text as hour,
              count(*) filter (where created_at > now() - interval '24 hours')::text as day
         from commerce.email_otps where ip = $1`,
      [ip],
    );
    if (Number(net?.hour ?? 0) >= PER_IP_HOUR) {
      return { ok: false, error: 'طلبت أكواد كتير من نفس الشبكة. جرّب تاني بعد ساعة.' };
    }
    if (Number(net?.day ?? 0) >= PER_IP_DAY) {
      return { ok: false, error: 'طلبت أكواد كتير من نفس الشبكة النهارده. جرّب بكرة.' };
    }
  }

  const all = await one<{ hour: string; day: string }>(
    `select count(*) filter (where created_at > now() - interval '1 hour')::text as hour,
            count(*) filter (where created_at > now() - interval '24 hours')::text as day
       from commerce.email_otps`,
  );
  if (Number(all?.hour ?? 0) >= GLOBAL_HOUR) {
    return { ok: false, error: 'الخدمة مشغولة دلوقتي. جرّب بعد شوية.' };
  }
  if (Number(all?.day ?? 0) >= GLOBAL_DAY) {
    return { ok: false, error: 'وصلنا لحد الرسايل اليومي. جرّب تاني بعد منتصف الليل.' };
  }

  const code = String(randomInt(100000, 1000000));
  await exec(
    `insert into commerce.email_otps (email, full_name, code_hash, expires_at, ip)
     values ($1, $2, $3, now() + ($4 || ' minutes')::interval, $5)`,
    [email, fullName || null, hashCode(email, code), String(CODE_TTL_MINUTES), ip],
  );

  const mail = otpEmail(code, fullName);
  const sent = await sendEmail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
  if (!sent.ok) {
    // A timeout may still have been accepted by Brevo, so the student may get the
    // code. Only throw it away on a definite rejection from the provider.
    if (sent.uncertain) return { ok: true };
    await exec(`delete from commerce.email_otps where email = $1 and code_hash = $2`, [email, hashCode(email, code)]);
    return { ok: false, error: 'مقدرناش نبعت الكود. جرّب تاني بعد شوية.' };
  }
  // Keep the table small: the index on (ip, created_at) makes this cheap.
  void exec(`delete from commerce.email_otps where created_at < now() - interval '1 day'`).catch(() => null);
  return { ok: true };
}

export type VerifyResult =
  | { ok: true; userId: string; created: boolean }
  | { ok: false; error: string };

/** Check the code, then create-or-return the account it belongs to. */
export async function verifyCode(email: string, code: string): Promise<VerifyResult> {
  const row = await one<{ id: string; full_name: string | null; code_hash: string; attempts: number }>(
    `select id, full_name, code_hash, attempts
       from commerce.email_otps
      where email = $1 and consumed_at is null and expires_at > now()
      order by created_at desc limit 1`,
    [email],
  );
  if (!row) return { ok: false, error: 'الكود انتهى أو مش موجود. اطلب كود جديد.' };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, error: 'محاولات كتير على الكود. اطلب كود جديد.' };

  if (row.code_hash !== hashCode(email, String(code).trim())) {
    await exec(`update commerce.email_otps set attempts = attempts + 1 where id = $1`, [row.id]);
    return { ok: false, error: 'الكود غلط. جرّب تاني.' };
  }

  await exec(`update commerce.email_otps set consumed_at = now() where id = $1`, [row.id]);

  const existing = await one<{ id: string }>(
    `select id from commerce.users where lower(email) = $1 limit 1`,
    [email],
  );
  if (existing) {
    await exec(`update commerce.users set email_verified_at = coalesce(email_verified_at, now()) where id = $1`, [existing.id]);
    return { ok: true, userId: existing.id, created: false };
  }

  const name = (row.full_name ?? '').trim();
  const created = await one<{ id: string }>(
    `insert into commerce.users (email, email_verified_at, full_name, role, is_active)
     values ($1, now(), $2, 'student', true) returning id`,
    [email, name || email.split('@')[0]],
  );
  if (!created) return { ok: false, error: 'مقدرناش نعمل الحساب. جرّب تاني.' };
  return { ok: true, userId: created.id, created: true };
}
