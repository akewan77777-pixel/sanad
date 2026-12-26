/**
 * The four chart shapes, drawn for a phone.
 *
 * One card per page so each can be photographed on its own. Hand-drawn SVG: no
 * chart library, no runtime weight, and the light, the hairline and the blue are
 * the panel's own. Sample numbers are realistic on purpose - an empty chart shows
 * him nothing about how it will look with his batch on it.
 */

import { ar } from '@/lib/manage/ar';

const BLUE = '#3A5BB8';
const BLUE_SOFT = 'rgba(58, 91, 184, .28)';
const FAINT = 'rgba(255,255,255,.09)';

const CARD: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255,255,255,.028) 0%, rgba(255,255,255,0) 42%), #0D0F10',
  border: '1px solid rgba(255,255,255,.07)',
  borderRadius: 20,
  padding: 18,
  boxShadow: '0 1px 0 rgba(255,255,255,.04) inset, 0 18px 40px -28px rgba(0,0,0,.9)',
};

const EXPLAIN = [
  'ده يقولك كل يوم كام طالب سجّل، وتشوف الأسبوع اللي الناس فيه بتزيد.',
  'ده يقولك كام طالب فتحوا آخر محاضرة، وكام واحد لسه ما فتحوهاش.',
  'ده متوسط درجات الطلاب في الامتحانات، وهل بقى أحسن من اللي قبله.',
  'ده يقولك مين دخل المنصة الأسبوع اللي فات، ومين غاب.',
];

function Head({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div>
      <p style={{ fontSize: 11, letterSpacing: '.14em', color: '#5D5F5C' }}>{label}</p>
      <p style={{ marginTop: 8, fontFamily: 'var(--sx-font-display)', fontWeight: 900, fontSize: 30, lineHeight: 1.2, color: '#F3F1EB' }}>
        {value}
      </p>
      <p style={{ marginTop: 4, fontSize: 11.5, color: '#8B8C87' }}>{hint}</p>
    </div>
  );
}

/** 1 - sign-ups per day, fourteen bars. */
function Signups() {
  const days = [3, 5, 4, 8, 6, 9, 12, 7, 10, 14, 9, 11, 15, 13];
  const max = Math.max(...days);
  return (
    <div style={CARD}>
      <Head label="تسجيلات جديدة" value={ar(98)} hint={`آخر أسبوعين · الذروة ${ar(15)} في يوم`} />
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 84, marginTop: 18 }}>
        {days.map((d, i) => (
          <span
            key={i}
            style={{
              flex: 1,
              height: `${Math.round((d / max) * 100)}%`,
              borderRadius: 3,
              background: i >= days.length - 2 ? BLUE : BLUE_SOFT,
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 10, color: '#5D5F5C' }}>
        <span>قبل أسبوعين</span>
        <span>النهارده</span>
      </div>
    </div>
  );
}

/** 2 - who opened the material. */
function Opened() {
  return (
    <div style={CARD}>
      <Head label="فتحوا المادة" value={`${ar(68)}٪`} hint={`${ar(68)} من ${ar(100)} طالب فتحوا آخر محاضرة`} />
      <div style={{ marginTop: 20, height: 14, borderRadius: 999, background: FAINT, overflow: 'hidden' }}>
        <div style={{ width: '68%', height: '100%', borderRadius: 999, background: BLUE }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 11.5 }}>
        <span style={{ color: '#F3F1EB' }}>فتحوا · {ar(68)}</span>
        <span style={{ color: '#8B8C87' }}>لسه · {ar(32)}</span>
      </div>
    </div>
  );
}

/** 3 - average exam score, as a ring. */
function Scores() {
  const pct = 74;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div style={CARD}>
      <Head label="متوسط الدرجات" value={`${ar(74)}٪`} hint={`+${ar(6)} عن الامتحان اللي قبله`} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 14 }}>
        <svg width="108" height="108" viewBox="0 0 108 108" aria-hidden>
          <circle cx="54" cy="54" r={r} fill="none" stroke={FAINT} strokeWidth="9" />
          <circle
            cx="54"
            cy="54"
            r={r}
            fill="none"
            stroke={BLUE}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * c} ${c}`}
            transform="rotate(-90 54 54)"
          />
        </svg>
      </div>
    </div>
  );
}

/** 4 - active against absent, last week. */
function Active() {
  const active = 142;
  const absent = 27;
  const share = Math.round((active / (active + absent)) * 100);
  return (
    <div style={CARD}>
      <Head label="نشطين آخر أسبوع" value={ar(142)} hint={`من ${ar(169)} طالب`} />
      <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
        <div style={{ flex: share, height: 14, borderRadius: 999, background: BLUE }} />
        <div style={{ flex: 100 - share, height: 14, borderRadius: 999, background: FAINT }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 11.5 }}>
        <span style={{ color: '#F3F1EB' }}>نشط · {ar(142)}</span>
        <span style={{ color: '#8B8C87' }}>غايب · {ar(27)}</span>
      </div>
    </div>
  );
}

const SET = [Signups, Opened, Scores, Active];
const NUMERALS = [1, 2, 3, 4];

export default async function Page({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const i = Math.min(Math.max(Number(n || '1'), 1), 4) - 1;
  const Chart = SET[i];
  return (
    <div className="sx" data-variant="b" style={{ display: 'flex', minHeight: '100svh', alignItems: 'center', padding: 18 }}>
      <div className="sx-glow" aria-hidden />
      <div style={{ position: 'relative', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 8 }}>
          <span className="sx-num" style={{ fontSize: 11, color: '#5D5F5C' }}>{ar(NUMERALS[i])}</span>
        </div>
        <Chart />
        <p style={{ marginTop: 10, fontSize: 12.5, lineHeight: 1.9, color: '#8B8C87', paddingInline: 2 }}>{EXPLAIN[i]}</p>
      </div>
    </div>
  );
}
