import { NextRequest } from 'next/server';
import { requireUser } from '../../../../lib/session';
import { one, q } from '../../../../lib/db';
import { isAiEnabled } from '../../../../lib/settings';
import {
  aiKey,
  chunkText,
  extractImageText,
  extractPdfText,
  questionsForChunk,
  summariseChunk,
  type GeneratedQuestion,
} from '../../../../lib/lecture-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_BYTES = 12 * 1024 * 1024;
const TIME_BUDGET_MS = 46_000;

type Stage = { type: 'stage'; pct: number; label: string };
type Done = { type: 'done'; materialId: string; examId: string | null; summaryChars: number; questions: number; notes: string[] };
type Fail = { type: 'error'; message: string; materialId?: string };

function line(payload: Stage | Done | Fail) {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (user.role !== 'admin') {
    return new Response(JSON.stringify({ error: 'غير مصرح' }), { status: 403 });
  }
  if (!(await isAiEnabled())) {
    return new Response(JSON.stringify({ error: 'الذكاء الاصطناعي متوقف حاليًا.' }), { status: 403 });
  }
  if (!aiKey()) {
    return new Response(JSON.stringify({ error: 'لا يوجد مفتاح خدمة مُهيّأ على الخادم.' }), { status: 503 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const subjectId = String(form?.get('subjectId') ?? '');
  if (!(file instanceof File) || !subjectId) {
    return new Response(JSON.stringify({ error: 'لم يصل الملف أو المادة.' }), { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return new Response(JSON.stringify({ error: 'حجم الملف أكبر من ١٢ ميجابايت. قسّمه أو ارفعه صورة بصورة.' }), { status: 413 });
  }

  const subject = await one<{ id: string; name_ar: string }>(
    `select id, name_ar from commerce.subjects where id = $1 limit 1`,
    [subjectId],
  );
  if (!subject) return new Response(JSON.stringify({ error: 'المادة غير موجودة.' }), { status: 404 });

  const mime = file.type || 'application/octet-stream';
  const isPdf = mime === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isImage = mime.startsWith('image/');
  if (!isPdf && !isImage) {
    return new Response(JSON.stringify({ error: 'النوع غير مدعوم. ارفع PDF أو صورة.' }), { status: 415 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const title = file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 160) || 'محاضرة مرفوعة';

  // the file is stored before anything else, so a failed generation never loses it
  const material = await one<{ id: string }>(
    `insert into commerce.materials (subject_id, title, description, file_name, mime_type, byte_size, file_data, is_published, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,false,$8) returning id`,
    [subject.id, title, null, file.name, mime, bytes.length, bytes, user.id],
  );
  const materialId = material!.id;
  const started = Date.now();
  const notes: string[] = [];

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const push = (p: Stage | Done | Fail) => controller.enqueue(line(p));
      try {
        push({ type: 'stage', pct: 12, label: 'تم حفظ الملف' });

        let text = '';
        if (isPdf) {
          push({ type: 'stage', pct: 20, label: 'قراءة صفحات الملف' });
          text = await extractPdfText(new Uint8Array(bytes));
        } else {
          push({ type: 'stage', pct: 20, label: 'قراءة الصورة' });
          text = await extractImageText(bytes.toString('base64'), mime);
        }
        text = text.replace(/\s+\n/g, '\n').trim();
        if (!text || text === 'غير_مقروء' || text.length < 80) {
          push({
            type: 'error',
            message: 'لم أستطع قراءة نص واضح من الملف. الملف محفوظ كما هو، ويمكنك رفعه بصيغة أوضح.',
            materialId,
          });
          controller.close();
          return;
        }

        const chunks = chunkText(text).slice(0, 6);
        if (chunkText(text).length > chunks.length) notes.push('الملف طويل، عولجت أول ٦ أجزاء منه.');
        push({ type: 'stage', pct: 30, label: `النص جاهز (${chunks.length} أجزاء)` });

        const summaries: string[] = [];
        const questions: GeneratedQuestion[] = [];
        for (let i = 0; i < chunks.length; i += 1) {
          const base = 30 + Math.round((55 * i) / chunks.length);
          if (Date.now() - started > TIME_BUDGET_MS) {
            notes.push('توقف التوليد عند حد الوقت، وحُفظ ما تم إنجازه.');
            break;
          }
          push({ type: 'stage', pct: base, label: `تلخيص الجزء ${i + 1} من ${chunks.length}` });
          summaries.push(await summariseChunk(chunks[i], i, chunks.length));
          if (Date.now() - started > TIME_BUDGET_MS) {
            notes.push('توقف التوليد عند حد الوقت، وحُفظ ما تم إنجازه.');
            break;
          }
          push({ type: 'stage', pct: base + Math.round(20 / chunks.length), label: `أسئلة الجزء ${i + 1} من ${chunks.length}` });
          questions.push(...(await questionsForChunk(chunks[i])));
        }

        const summary = summaries.filter(Boolean).join('\n\n');
        push({ type: 'stage', pct: 88, label: 'حفظ الملخص والأسئلة' });

        await one(
          `update commerce.materials set description = $2 where id = $1`,
          [materialId, summary.slice(0, 20000)],
        );

        let examId: string | null = null;
        if (questions.length) {
          const hasBoth = questions.some((q) => q.kind === 'mcq') && questions.some((q) => q.kind === 'truefalse');
          const exam = await one<{ id: string }>(
            `insert into commerce.exams (subject_id, title, description, kind, duration_minutes, is_published, created_by)
             values ($1,$2,$3,$4,null,false,$5) returning id`,
            [
              subject.id,
              `أسئلة محاضرة: ${title}`.slice(0, 180),
              'أسئلة مولّدة من محاضرة مرفوعة، تحتاج مراجعة قبل النشر.',
              hasBoth ? 'mixed' : 'mcq',
              user.id,
            ],
          );
          examId = exam!.id;
          // Bulk insert: one round trip for all questions, one for all options (was 1 + 1 query per question).
          if (questions.length) {
            const qParams: unknown[] = [];
            const qRows = questions.map((question, i) => {
              const b = i * 5;
              qParams.push(
                examId,
                question.kind === 'truefalse' ? 'true_false' : 'mcq',
                question.prompt,
                question.explanation ?? null,
                i,
              );
              return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},1,$${b + 5})`;
            });
            const inserted = await q<{ id: string; sort_order: number }>(
              `insert into commerce.questions (exam_id, kind, prompt, explanation, points, sort_order)
               values ${qRows.join(',')} returning id, sort_order`,
              qParams,
            );
            const idByOrder = new Map(inserted.map((row) => [Number(row.sort_order), row.id]));
            const optParams: unknown[] = [];
            const optRows: string[] = [];
            questions.forEach((question, i) => {
              const questionId = idByOrder.get(i);
              if (!questionId) return;
              question.options.forEach((option, optionIndex) => {
                const b = optParams.length;
                optParams.push(questionId, option.label, option.correct, optionIndex);
                optRows.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4})`);
              });
            });
            if (optRows.length) {
              await q(
                `insert into commerce.question_options (question_id, label, is_correct, sort_order) values ${optRows.join(',')}`,
                optParams,
              );
            }
          }
        }

        push({ type: 'stage', pct: 100, label: 'تم' });
        push({
          type: 'done',
          materialId,
          examId,
          summaryChars: summary.length,
          questions: questions.length,
          notes,
        });
        controller.close();
      } catch (error) {
        console.error('lecture-failed', error instanceof Error ? `${error.message}\n${error.stack}` : String(error));
        const message =
          error instanceof Error && error.message === 'NO_KEY'
            ? 'لا يوجد مفتاح خدمة مُهيّأ على الخادم.'
            : 'تعذّر إكمال التوليد. الملف محفوظ كما هو، ويمكنك المحاولة مرة أخرى.';
        push({ type: 'error', message, materialId });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
  });
}
