import { NextRequest } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { q } from '../../../../lib/db';
import { AI_MODEL, ensureAiTable, systemPrompt } from '../../../../lib/ai';
import { isAiEnabled } from '../../../../lib/settings';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Row = { role: string; content: string };

function provider() {
  const gemini = (process.env.GEMINI_API_KEY ?? '').trim();
  if (gemini.length > 20) {
    const model = (process.env.GEMINI_MODEL ?? 'gemini-2.0-flash').trim();
    return {
      kind: 'gemini' as const,
      key: gemini,
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${gemini}`,
      model,
    };
  }
  const openai = (process.env.OPENAI_API_KEY ?? '').trim();
  if (openai.length > 20) {
    return { kind: 'openai' as const, key: openai, url: 'https://api.openai.com/v1/chat/completions', model: AI_MODEL };
  }
  return null;
}

export async function POST(req: NextRequest) {
  if (!(await isAiEnabled())) {
    return new Response(JSON.stringify({ error: 'الذكاء الاصطناعي متوقف حاليًا.' }), { status: 403, headers: { 'content-type': 'application/json' } });
  }
  const user = await getSessionUser();
  if (!user) return new Response('unauthorized', { status: 401 });

  await ensureAiTable();
  // A daily cap per student: the assistant costs money per question, so a
  // scripted loop must not be able to spend it.
  const used = await q<{ n: string }>(
    `select count(*)::text as n from commerce.ai_messages
      where user_id = $1 and role = 'user' and created_at > now() - interval '24 hours'`,
    [user.id],
  );
  if (Number(used[0]?.n ?? 0) >= 30) {
    return new Response(
      JSON.stringify({ error: 'وصلت للحد اليومي للمساعد (30 سؤال). جرّب تاني بكرة.' }),
      { status: 429, headers: { 'content-type': 'application/json' } },
    );
  }

  const p = provider();
  if (!p) return new Response('ai_not_configured', { status: 503 });

  const body = (await req.json().catch(() => null)) as { message?: string; context?: string } | null;
  const message = (body?.message ?? '').trim().slice(0, 4000);
  if (!message) return new Response('empty', { status: 400 });

  await q(`insert into commerce.ai_messages (user_id, role, content) values ($1, 'user', $2)`, [user.id, message]);

  const history = await q<Row>(
    `select role, content from commerce.ai_messages where user_id = $1 order by created_at desc limit 16`,
    [user.id],
  );
  const ordered = history.reverse();
  const sys = systemPrompt((body?.context ?? '').slice(0, 600));

  const init: RequestInit =
    p.kind === 'gemini'
      ? {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            contents: ordered.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            systemInstruction: { parts: [{ text: sys }] },
            generationConfig: { temperature: 0.6, maxOutputTokens: 1200 },
          }),
        }
      : {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${p.key}` },
          body: JSON.stringify({
            model: p.model,
            stream: true,
            temperature: 0.6,
            max_tokens: 1200,
            messages: [
              { role: 'system', content: sys },
              ...ordered.map((m) => ({
                role: m.role === 'assistant' ? 'assistant' : 'user',
                content: m.content,
              })),
            ],
          }),
        };

  const upstream = await fetch(p.url, init).catch(() => null);

  if (!upstream || !upstream.ok || !upstream.body) {
    const detail = upstream ? await upstream.text().catch(() => '') : '';
    return new Response(`ai_error ${upstream?.status ?? 0} ${detail.slice(0, 200)}`, { status: 502 });
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let full = '';

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body!.getReader();
      let buf = '';
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop() ?? '';
          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith('data:')) continue;
            const payload = t.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            try {
              const json = JSON.parse(payload) as {
                choices?: { delta?: { content?: string } }[];
                candidates?: { content?: { parts?: { text?: string }[] } }[];
              };
              const delta =
                p.kind === 'gemini'
                  ? (json.candidates?.[0]?.content?.parts ?? []).map((x) => x.text ?? '').join('')
                  : (json.choices?.[0]?.delta?.content ?? '');
              if (delta) {
                full += delta;
                controller.enqueue(encoder.encode(delta));
              }
            } catch {
              /* ignore keepalives */
            }
          }
        }
      } finally {
        controller.close();
        if (full.trim()) {
          await q(`insert into commerce.ai_messages (user_id, role, content) values ($1, 'assistant', $2)`, [
            user.id,
            full.trim(),
          ]).catch(() => null);
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-accel-buffering': 'no',
    },
  });
}
