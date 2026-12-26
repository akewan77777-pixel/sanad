import type { AdminPulse } from '../../lib/admin-pulse';

/**
 * The control surface: four answers, in the order a person running this needs them.
 * Every number comes from getAdminPulse(); nothing here is a placeholder, so an
 * empty platform reads as empty rather than as a demo.
 */
function Tile({ label, value, note, tone = 'plain' }: { label: string; value: string; note: string; tone?: 'plain' | 'warn' }) {
  return (
    <div className="glass rounded-[22px] p-4">
      <p className="text-[10.5px] tracking-[0.14em] text-ivory/45">{label}</p>
      <p className={`num mt-2 text-[26px] font-black leading-none ${tone === 'warn' ? 'text-amber-400' : 'text-ivory'}`}>{value}</p>
      <p className="mt-2 text-[11px] leading-5 text-ivory/45">{note}</p>
    </div>
  );
}

function hourLabel(h: number) {
  if (h === 0) return '12 ص';
  if (h < 12) return `${h} ص`;
  if (h === 12) return '12 م';
  return `${h - 12} م`;
}

function lagText(days: number | null) {
  if (days === null) return 'مفيش نشاط';
  if (days === 0) return 'النهاردة';
  if (days === 1) return 'امبارح';
  return `من ${days} يوم`;
}

export function PulseSurface({ pulse }: { pulse: AdminPulse }) {
  const max = Math.max(1, ...pulse.hours.map((h) => h.n));
  const byHour = new Map(pulse.hours.map((h) => [h.hour, h.n]));

  return (
    <section className="mt-7">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[12px] tracking-[0.18em] text-ivory/45">نبض المنصة</h2>
          <p className="mt-1.5 text-[11.5px] leading-6 text-ivory/40">آخر ١٤ يوم، من غير حسابات تجريبية.</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Tile
          label="حركة الطلاب"
          value={String(pulse.activityTotal)}
          note={pulse.activityTotal === 0 ? 'مفيش محاضرة اتفتحت ولا امتحان اتسلّم في المدة دي.' : 'فتح محاضرة، قراية ملخص، أو بداية امتحان.'}
        />
        <Tile
          label="وقت الذروة"
          value={pulse.peakHour === null ? '—' : hourLabel(pulse.peakHour)}
          note={pulse.peakHour === null ? 'محتاج حركة الأول عشان أعرف الوقت.' : 'الساعة اللي فيها أكتر نشاط.'}
        />
        <Tile
          label="مستني تصحيح"
          value={String(pulse.ungraded)}
          note={pulse.ungraded === 0 ? 'مفيش إجابة مقالية مستنية درجة.' : pulse.oldestUngraded ? `أقدم واحدة متسلّمة من ${lagText(Math.floor((Date.now() - Date.parse(pulse.oldestUngraded)) / 86_400_000))}.` : 'إجابات مقالية مستنية درجة.'}
          tone={pulse.ungraded > 0 ? 'warn' : 'plain'}
        />
      </div>

      <div className="glass mt-3 rounded-[22px] p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[12.5px] font-bold text-ivory">النشاط على مدار اليوم</p>
          <p className="text-[10.5px] text-ivory/40">بتوقيت القاهرة</p>
        </div>
        <div className="mt-4 flex h-24 items-end gap-[3px]" dir="ltr">
          {Array.from({ length: 24 }, (_, h) => {
            const n = byHour.get(h) ?? 0;
            const height = n === 0 ? 2 : Math.max(6, Math.round((n / max) * 88));
            return (
              <div key={h} className="flex flex-1 flex-col items-center justify-end gap-1">
                <div
                  className={`w-full rounded-t-[3px] ${n === 0 ? 'bg-tint/[0.08]' : 'bg-gradient-to-t from-lavender/40 to-lavender'}`}
                  style={{ height: `${height}px` }}
                  title={`${hourLabel(h)} — ${n}`}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-[9.5px] text-ivory/35" dir="ltr">
          <span>12 ص</span>
          <span>6 ص</span>
          <span>12 م</span>
          <span>6 م</span>
          <span>11 م</span>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="glass rounded-[22px] p-4">
          <p className="text-[12.5px] font-bold text-ivory">المواد: مين متأخر؟</p>
          {pulse.subjects.length === 0 ? (
            <p className="mt-3 text-[11.5px] leading-6 text-ivory/45">مفيش مواد على المنصة لسه.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {pulse.subjects.map((s) => {
                const content = s.materials + s.lessons + s.exams;
                return (
                  <li key={s.id} className="rounded-2xl bg-tint/[0.04] px-3 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-[12.5px] font-semibold text-ivory">{s.name}</p>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${s.lagDays !== null && s.lagDays > 7 ? 'bg-amber-400/15 text-amber-300' : 'bg-tint/[0.08] text-ivory/55'}`}>
                        {lagText(s.lagDays)}
                      </span>
                    </div>
                    <p className="num mt-1 text-[10.5px] text-ivory/40">
                      {content} محتوى · {s.readers} طالب فتح حاجة
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="glass rounded-[22px] p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[12.5px] font-bold text-ivory">محاضرات محدش فتحها</p>
            <span className="num text-[11px] text-ivory/45">{pulse.neverOpenedTotal}</span>
          </div>
          {pulse.neverOpened.length === 0 ? (
            <p className="mt-3 text-[11.5px] leading-6 text-ivory/45">
              {pulse.neverOpenedTotal === 0 ? 'مفيش محاضرة منشورة من غير فتح.' : 'كل المحاضرات اتفتحت.'}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {pulse.neverOpened.map((l) => (
                <li key={l.id} className="rounded-2xl bg-tint/[0.04] px-3 py-2.5">
                  <p className="truncate text-[12.5px] text-ivory">{l.title}</p>
                  <p className="mt-0.5 text-[10.5px] text-ivory/40">{l.subject}</p>
                </li>
              ))}
            </ul>
          )}
          {pulse.neverOpenedTotal > pulse.neverOpened.length ? (
            <p className="mt-2 text-[10.5px] text-ivory/35">و {pulse.neverOpenedTotal - pulse.neverOpened.length} غيرهم.</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
