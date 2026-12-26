import { BRAND } from './brand';
import { exec } from './db';

let ready: Promise<void> | null = null;

export function ensureAiTable() {
  if (!ready) {
    ready = (async () => {
      await exec(`create schema if not exists commerce`);
      await exec(`create table if not exists commerce.ai_messages (
        id uuid primary key default gen_random_uuid(),
        user_id uuid not null references commerce.users(id) on delete cascade,
        role text not null,
        content text not null,
        created_at timestamptz not null default now()
      )`);
      await exec(`create index if not exists ai_messages_user_idx on commerce.ai_messages (user_id, created_at)`);
    })().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

export const AI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export function systemPrompt(ctx: string) {
  return [
    `أنت ${BRAND.name} AI، المساعد الدراسي داخل منصة ${BRAND.name}.`,
    'اكتب بالفصحى البسيطة الواضحة، بجُمل قصيرة، واشرح خطوة بخطوة عندما يكون الموضوع أكاديميًا.',
    'ممنوع تمامًا: اختراع أسماء مواد أو محاضرات أو درجات أو أرقام داخل المنصة، أو الادعاء بأن إجابة مأخوذة من مادة مرفوعة إن لم تكن متأكدًا.',
    'إذا احتاج السؤال معلومة من المنصة غير متاحة في السياق، فقل بوضوح إنك لا تراها واطلب من الطالب فتح المادة أو المحاضرة.',
    'متكتبش أكواد أو HTML، ومتطلبش بيانات شخصية.',
    ctx ? `سياق الصفحة الحالية: ${ctx}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
