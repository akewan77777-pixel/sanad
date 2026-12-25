/**
 * Christmas atmosphere, 2D only: velvet ground, ambient gold light, bokeh,
 * pine at the edges and a fine grain. Pure CSS/SVG, no canvas, no WebGL.
 * Every position is derived from the index, never from Math.random, so the
 * server and the browser always render the same markup.
 */
const BOKEH = Array.from({ length: 7 }, (_, i) => {
  const x = (i * 37 + 11) % 100;
  const y = (i * 53 + 7) % 100;
  const size = 26 + ((i * 17) % 74);
  const delay = ((i * 13) % 90) / 10;
  const dur = 16 + ((i * 7) % 14);
  const op = 0.1 + (((i * 11) % 9) / 100) * 2.2;
  return { x, y, size, delay, dur, op };
});

const STARS = Array.from({ length: 6 }, (_, i) => {
  const x = (i * 61 + 5) % 96 + 2;
  const y = (i * 29 + 9) % 92 + 3;
  const size = 5 + ((i * 3) % 6);
  const delay = ((i * 23) % 70) / 10;
  return { x, y, size, delay };
});

function Star({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M12 0 L13.6 10.4 L24 12 L13.6 13.6 L12 24 L10.4 13.6 L0 12 L10.4 10.4 Z" fill="currentColor" />
    </svg>
  );
}

export function ChristmasBackground() {
  return (
    <div className="kx-bg" aria-hidden="true">
      <div className="kx-bg__veil" />
      <div className="kx-bg__glow kx-bg__glow-a" />
      <div className="kx-bg__glow kx-bg__glow-b" />
      <div className="kx-bg__bokeh">
        {BOKEH.map((b, i) => (
          <span
            key={i}
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: b.size,
              height: b.size,
              opacity: b.op,
              animationDelay: `-${b.delay}s`,
              animationDuration: `${b.dur}s`,
            }}
          />
        ))}
      </div>
      <div className="kx-bg__stars">
        {STARS.map((s, i) => (
          <span key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `-${s.delay}s`, color: 'rgb(var(--kx-gold-hi))' }}>
            <Star size={s.size} />
          </span>
        ))}
      </div>

      <svg className="kx-bg__pine kx-bg__pine-tl" viewBox="0 0 220 160" aria-hidden="true">
        <g stroke="rgb(var(--kx-emerald-hi))" strokeWidth="2.2" fill="none" opacity="0.5" strokeLinecap="round">
          <path d="M0 10 C 60 24, 120 44, 210 96" />
          {Array.from({ length: 11 }, (_, i) => {
            const t = i / 10;
            const x = 14 + t * 186;
            const y = 16 + t * 74;
            return <path key={i} d={`M${x} ${y} l ${-16 - i} ${10 + i * 0.6} M${x} ${y} l ${-12 - i} ${-12 - i * 0.4}`} strokeWidth="1.5" opacity={0.42} />;
          })}
        </g>
      </svg>
      <svg className="kx-bg__pine kx-bg__pine-br" viewBox="0 0 220 160" aria-hidden="true">
        <g stroke="rgb(var(--kx-emerald-hi))" strokeWidth="2.2" fill="none" opacity="0.45" strokeLinecap="round">
          <path d="M220 150 C 160 136, 100 116, 10 64" />
          {Array.from({ length: 11 }, (_, i) => {
            const t = i / 10;
            const x = 206 - t * 186;
            const y = 144 - t * 74;
            return <path key={i} d={`M${x} ${y} l ${16 + i} ${-10 - i * 0.6} M${x} ${y} l ${12 + i} ${12 + i * 0.4}`} strokeWidth="1.5" opacity={0.4} />;
          })}
        </g>
      </svg>

      <div className="kx-bg__grain" />
    </div>
  );
}
