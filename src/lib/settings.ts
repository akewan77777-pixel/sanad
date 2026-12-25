import { q } from './db';

/** Small typed wrapper over commerce.settings (key text, value jsonb). */
export async function getSetting<T>(key: string): Promise<T | null> {
  const rows = await q<{ value: T }>(`select value from commerce.settings where key = $1`, [key]);
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await q(
    `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

export type AiSettings = { enabled: boolean };

/** AI is on unless an admin explicitly turned it off. */
export async function getAiSettings(): Promise<AiSettings> {
  const value = await getSetting<{ enabled?: boolean }>('ai');
  return { enabled: value?.enabled !== false };
}

export async function isAiEnabled(): Promise<boolean> {
  return (await getAiSettings()).enabled;
}

/* ---------------- exam defaults ---------------- */

export type ExamDefaults = {
  attempts_allowed: number | null;
  duration_minutes: number | null;
  pass_percent: number;
  kind: string;
  shuffle_questions: boolean;
};

export const EXAM_DEFAULTS_FALLBACK: ExamDefaults = {
  attempts_allowed: null,
  duration_minutes: null,
  pass_percent: 50,
  kind: 'mcq',
  shuffle_questions: false,
};

/** What a new exam starts with until an admin says otherwise. */
export async function getExamDefaults(): Promise<ExamDefaults> {
  const value = await getSetting<Partial<ExamDefaults>>('exam_defaults').catch(() => null);
  const n = (v: unknown, fallback: number | null) => {
    const num = Number(v);
    return Number.isFinite(num) && num > 0 ? num : fallback;
  };
  return {
    attempts_allowed: n(value?.attempts_allowed, null),
    duration_minutes: n(value?.duration_minutes, null),
    pass_percent: Math.min(100, Math.max(0, n(value?.pass_percent, 50) ?? 50)),
    kind: typeof value?.kind === 'string' && value.kind ? value.kind : 'mcq',
    shuffle_questions: value?.shuffle_questions === true,
  };
}

/* ---------------- notification switches ---------------- */

export type NotificationPrefs = {
  signup: boolean;
  exam_finished: boolean;
  question_report: boolean;
  publish: boolean;
};

export const NOTIFICATION_FALLBACK: NotificationPrefs = {
  signup: true,
  exam_finished: true,
  question_report: true,
  publish: true,
};

/** Every kind is on until an admin turns it off. */
export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const value = await getSetting<Partial<NotificationPrefs>>('notifications').catch(() => null);
  return {
    signup: value?.signup !== false,
    exam_finished: value?.exam_finished !== false,
    question_report: value?.question_report !== false,
    publish: value?.publish !== false,
  };
}
