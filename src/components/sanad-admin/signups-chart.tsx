import { ar } from '@/lib/manage/ar';

/**
 * تسجيلات جديدة — sign-ups per day, read from the student rows.
 *
 * Drawn by hand: no chart library, and the only thing coloured is the last two
 * days, which is the accent doing one job instead of decorating.
 */
const ACCENT = 'var(--primary)';
const SOFT = 'color-mix(in oklab, var(--primary) 26%, transparent)';

const fmt = new Intl.DateTimeFormat('ar-EG', { weekday: 'short', timeZone: 'Africa/Cairo' });

export function SignupsChart({ days }: { days: { day: string; n: number }[] }) {
  const total = days.reduce((s, d) => s + d.n, 0);
  const max = Math.max(1, ...days.map((d) => d.n));
  const peak = days.reduce((a, b) => (b.n > a.n ? b : a), days[0] ?? { day: '', n: 0 });

  return (
    <div className="sx-panel" style={{ padding: 18 }}>
      <div className="sx-row" style={{ paddingTop: 0, borderTop: 'none' }}>
        <div className="grow">
          <p className="sx-label" style={{ margin: 0 }}>تسجيلات جديدة</p>
          {total > 0 ? (
            <p className="sx-num" style={{ fontSize: 30, lineHeight: 1.25, color: 'var(--text-1)', marginTop: 6 }}>
              {ar(total)}
            </p>
          ) : null}
          <p className="sx-meta">
            {total === 0
              ? 'آخر أسبوعين'
              : `آخر أسبوعين · الذروة ${ar(peak.n)} في يوم ${fmt.format(new Date(peak.day))}`}
          </p>
        </div>
      </div>

      {total === 0 ? (
        <div className="sx-empty" style={{ marginTop: 14 }}>
          <p>مفيش تسجيلات في آخر أسبوعين. أول طالب يسجّل هيبان هنا في نفس اليوم.</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 88, marginTop: 16 }} dir="rtl">
            {days.map((d, i) => {
              const last = i >= days.length - 2;
              return (
                <span
                  key={d.day}
                  title={`${fmt.format(new Date(d.day))} · ${ar(d.n)}`}
                  style={{
                    flex: 1,
                    height: `${Math.max(4, Math.round((d.n / max) * 100))}%`,
                    borderRadius: 3,
                    background: last ? ACCENT : SOFT,
                    boxShadow: last ? 'var(--bloom)' : 'none',
                  }}
                />
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 4, marginTop: 8 }} dir="rtl">
            {days.map((d, i) => (
              <span
                key={d.day}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  fontSize: 9.5,
                  color: 'var(--sx-faint)',
                  fontFamily: 'var(--sx-font-display)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}
              >
                {i % 3 === 0 || i === days.length - 1 ? fmt.format(new Date(d.day)).replace('،', '') : ''}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
