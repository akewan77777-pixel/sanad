import { requireUser } from '../../../lib/session';
import { one } from '../../../lib/db';
import { SanadNav } from '../../../components/sanad-nav';
import { SanadHeader } from '../../../components/sanad-header';
import { Screen } from '../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

type Stats = { graded: string; perfect: string; answered: string; days: string; materials: string; best: string | null };

/* الإنجازات — presentation only. The same single query, the same eight badges
   with the same thresholds, and the same rule: every badge is counted from real
   work in the database, and a locked one shows exactly what is left. */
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

  const badges = [
    { key: 'first', label: 'أول خطوة', detail: 'خلّصت أول اختبار', have: graded, need: 1, unit: 'اختبار' },
    { key: 'five', label: 'ماشي بثبات', detail: '٥ اختبارات خلّصتها', have: graded, need: 5, unit: 'اختبار' },
    { key: 'ten', label: 'مدمن مراجعة', detail: '١٠ اختبارات خلّصتها', have: graded, need: 10, unit: 'اختبار' },
    { key: 'perfect', label: 'الدرجة الكاملة', detail: 'اختبار كامل من غير غلطة', have: perfect, need: 1, unit: 'مرة' },
    { key: 'hundred', label: 'مئة سؤال', detail: '١٠٠ سؤال جاوبت عليهم', have: answered, need: 100, unit: 'سؤال' },
    { key: 'streak', label: 'مذاكرة منتظمة', detail: '٧ أيام مختلفة فيهم شغل', have: days, need: 7, unit: 'يوم' },
    { key: 'library', label: 'صاحب المكتبة', detail: '٥ ملخصات فتحتها', have: materials, need: 5, unit: 'ملخص' },
    { key: 'top', label: 'أعلى من ٩٠٪', detail: 'جبت ٩٠٪ أو أكتر في اختبار', have: best, need: 90, unit: '٪' },
  ];

  const unlocked = badges.filter((b) => b.have >= b.need).length;
  const line = `${new Intl.NumberFormat('ar-EG').format(unlocked)} من ${new Intl.NumberFormat('ar-EG').format(badges.length)} شارة مفتوحة`;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise"><SanadHeader line={line} /></div>

        <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الإنجازات</h1>
          <p className="type-caption mt-[var(--sp-2)]" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.6 }}>
            كل شارة بتتحسب من شغلك الحقيقي على المنصة، والمقفول بيوريك فاضل إيه بالظبط.
          </p>
        </div>

        <div className="ref-rise ref-rise-3 grid grid-cols-2" style={{ marginTop: 'var(--sp-4)', gap: 'var(--card-gap)' }}>
          {badges.map((b) => {
            const on = b.have >= b.need;
            const pct = Math.min(100, Math.round((b.have / Math.max(1, b.need)) * 100));
            return (
              <div key={b.key} style={{
                background: 'var(--card-fill)',
                borderRadius: 'var(--r-tile)',
                padding: 'var(--card-pad)',
                border: `1px solid ${on ? 'rgba(49,108,241,.45)' : 'rgba(255,255,255,.06)'}`,
                opacity: on ? 1 : 0.72,
              }}>
                <div className="flex items-start justify-between">
                  <span className="grid place-items-center rounded-full"
                    style={{
                      width: 'var(--row-obj)', height: 'var(--row-obj)',
                      background: on ? 'rgba(49,108,241,.18)' : 'rgba(255,255,255,.05)',
                      color: on ? '#9DBAFF' : 'rgba(255,255,255,.4)',
                    }}>
                    <span style={{ fontSize: 'var(--fs-caption)', fontWeight: 700 }}>{on ? '✓' : '·'}</span>
                  </span>
                  <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    <span className="sanad-fig">{Math.min(b.have, b.need)}</span>/<span className="sanad-fig">{b.need}</span>
                  </span>
                </div>
                <p className="type-body mt-[var(--sp-3)]" style={{ color: '#FFFFFF', fontWeight: 700, fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>
                  {b.label}
                </p>
                <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.55 }}>{b.detail}</p>
                <div className="mt-[var(--sp-2)] overflow-hidden" style={{ height: '3px', borderRadius: 'var(--r-pill)', background: 'rgba(255,255,255,.10)' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: on ? 'hsl(var(--accent))' : 'rgba(255,255,255,.35)' }} />
                </div>
              </div>
            );
          })}
        </div>

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
