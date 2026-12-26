import { BRAND } from './brand';
/**
 * Transactional email through Brevo (free plan: 9,000 emails/month, 300/day).
 * The API key lives in the environment only; nothing here is client-side.
 */

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

/** Verified sender on the Brevo account. Replace with a domain address once one exists. */
export const EMAIL_FROM = { name: BRAND.name, email: 'akewan7777777@gmail.com' } as const;

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

export type SendEmailResult =
  | { ok: true; messageId?: string }
  // uncertain: the request may have reached Brevo even though we never saw a reply.
  | { ok: false; error: string; uncertain?: boolean };

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return { ok: false, error: 'missing_brevo_api_key' };

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: EMAIL_FROM,
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
        textContent: input.text,
        ...(input.replyTo ? { replyTo: { email: input.replyTo } } : {}),
      }),
      // A student is waiting on this code; do not hang a request forever.
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { ok: false, error: `brevo_${res.status}${body ? `: ${body.slice(0, 200)}` : ''}` };
    }

    const data = (await res.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true, messageId: data.messageId };
  } catch (err) {
    // Timeout or network drop: we cannot tell whether Brevo accepted it.
    return { ok: false, error: err instanceof Error ? err.message : 'network_error', uncertain: true };
  }
}
