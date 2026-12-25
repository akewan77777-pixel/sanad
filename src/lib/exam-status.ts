export type ExamStatusInput = {
  is_published: boolean;
  questions: number;
  attempts: number;
  pending: number;
  graded: number;
};

export type ExamStatus = { key: 'draft' | 'hidden' | 'incomplete' | 'pending' | 'graded' | 'published'; label: string; tone: 'muted' | 'warn' | 'accent' | 'ok' };

/** One place that decides how an exam's state is described, so every admin screen says the same thing. */
export function examStatus(e: ExamStatusInput): ExamStatus {
  if (!e.is_published) {
    return e.questions === 0 ? { key: 'draft', label: 'مسودة', tone: 'muted' } : { key: 'hidden', label: 'مخفي', tone: 'muted' };
  }
  if (e.questions === 0) return { key: 'incomplete', label: 'ناقص — من غير أسئلة', tone: 'warn' };
  if (e.pending > 0) return { key: 'pending', label: `${e.pending} بانتظار التصحيح`, tone: 'warn' };
  if (e.attempts > 0 && e.graded === e.attempts) return { key: 'graded', label: 'منشور — التصحيح خلص', tone: 'ok' };
  return { key: 'published', label: 'منشور', tone: 'accent' };
}

export const statusToneClass: Record<ExamStatus['tone'], string> = {
  muted: 'border-tint/20 bg-tint/[0.06] text-muted',
  warn: 'border-amber-400/40 bg-amber-400/10 text-amber-600 dark:text-amber-300',
  accent: 'border-lavender/40 bg-lavender/10 text-lavender',
  ok: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-700 dark:text-emerald-300',
};
