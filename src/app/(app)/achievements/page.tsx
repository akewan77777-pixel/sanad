import Link from 'next/link';
import type { ReactElement } from 'react';
import { requireUser } from '../../../lib/session';
import { one } from '../../../lib/db';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { Target } from '../../../components/icons/Target';
import { Medal } from '../../../components/icons/Medal';
import { ClipboardCheck } from '../../../components/icons/ClipboardCheck';
import { BookOpen } from '../../../components/icons/BookOpen';
import { PlayCircle } from '../../../components/icons/PlayCircle';
import { TrendingUp } from '../../../components/icons/TrendingUp';
import { BarChart3 } from '../../../components/icons/BarChart3';
import { ListChecks } from '../../../components/icons/ListChecks';

export const dynamic = 'force-dynamic';

type Stats = {
  graded: string;
  perfect: string;
  answered: string;
  days: string;
  materials: string;
  best: string | null;
};

/**
 * رف الإنجازات: كل شارة بتتحسب من أرقام حقيقية في الداتابيز، مش من عدّاد
 * تزييني. المقفول بيوري الطالب فاضل إيه بالظبط.
 */
export default async function AchievementsPage() {
  const user = await requireUser();

  const stats = await one<Stats>(
    `select
       (select count(*) from commerce.attempts where user_id = $1 and status = 'graded')::text as graded,
       (select count(*) from commerce.attempts where user_id = $1 and status = 'graded' and max_score > 0 and score = max_score)::text as perfect,
       (select count(*) from commerce.answers a join commerce.attempts t on t.id = a.attempt_id where t.user_id = $1)::text as answered,
       (select count(distinct date_trunc('day', coalesce(submitted_at, started_at)))
          from commerce.attempts where user_id = $1)::text as days,
       (select count(*) from commerce.material_views where user_id = $1)::text as materials,
       (select round(max(score / nullif(max_score,0) * 100))::text from commerce.attempts where user_id = $1 and status = 'graded') as best`,
    [user.id],
  ).catch(() => null);

  const n = (v: string | undefined) => Number(v ?? 0);
  const graded = n(stats?.graded);
  const perfect = n(stats?.perfect);
  const answered = n(stats?.answered);
  const days = n(stats?.days);
  const materials = n(stats?.materials);
  const best = n(stats?.best ?? '0');

  const badges: { key: string; label: string; detail: string; have: number; need: number; icon: (p: { className?: string; strokeWidth?: number }) => ReactElement }[] = [
    { key: 'first', label: 'أول خطوة', detail: 'خلّصت أول اختبار', have: graded, need: 1, icon: Target },
    { key: 'five', label: 'ماشي بثبات', detail: '٥ اختبارات خلّصتها', have: graded, need: 5, icon: PlayCircle },
    { key: 'ten', label: 'مدمن مراجعة', detail: '١٠ اختبارات خلّصتها', have: graded, need: 10, icon: Medal },
    { key: 'perfect', label: 'الدرجة الكاملة', detail: 'اختبار كامل من غير غلطة', have: perfect, need: 1, icon: Target },
    { key: 'hundred', label: 'مئة سؤال', detail: '١٠٠ سؤال جاوبت عليهم', have: answered, need: 100, icon: ListChecks },
    { key: 'streak', label: 'مذاكرة منتظمة', detail: '٧ أيام مختلفة فيهم شغل', have: days, need: 7, icon: ClipboardCheck },
    { key: 'library', label: 'صاحب المكتبة', detail: '٥ ملخصات فتحتها', have: materials, need: 5, icon: BookOpen },
    { key: 'top', label: 'أعلى من ٩٠٪', detail: 'جبت ٩٠٪ أو أكتر في اختبار', have: best, need: 90, icon: TrendingUp },
  ];

  const unlocked = badges.filter((b) => b.have >= b.need).length;

  return (
    <div className="mx-auto w-full max-w-[820px]">
      <Link href="/home" className="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} /> الرئيسية
      </Link>

      <header className="mt-4">
        <h1 className="font-display text-[26px] font-black text-ivory">رف الإنجازات</h1>
        <p className="mt-2 text-[13px] leading-6 text-ivory/55">
          {unlocked} من {badges.length} شارات مفتوحة. كل شارة بتتحسب من شغلك الحقيقي على المنصة.
        </p>
      </header>

      <ul className="mt-6 grid grid-cols-2 gap-3">
        {badges.map((badge) => {
          const done = badge.have >= badge.need;
          const pct = Math.min(100, Math.round((badge.have / badge.need) * 100));
          return (
            <li
              key={badge.key}
              className={`rounded-[24px] p-4 ${done ? 'sand-flat' : 'glass-soft opacity-80'}`}
            >
              <span
                className={`grid h-9 w-9 place-items-center rounded-2xl ${done ? 'bg-lime/15 text-lime-ink' : 'bg-tint/10 text-ivory/40'}`}
                aria-hidden
              >
                <badge.icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </span>
              <p className="mt-2 font-display text-[13.5px] font-bold text-ivory">{badge.label}</p>
              <p className="mt-1 text-[11px] leading-6 text-ivory/50">{badge.detail}</p>
              {done ? (
                <p className="mt-2 text-[10.5px] font-semibold text-lime-ink">مفتوحة ✓</p>
              ) : (
                <div className="mt-2">
                  <div className="h-1.5 overflow-hidden rounded-full bg-tint/10">
                    <div className="h-full rounded-full bg-lavender/70" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="num mt-1 text-[10px] text-ivory/40">
                    {badge.have} / {badge.need}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
