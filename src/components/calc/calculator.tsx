'use client';

import { useMemo, useState } from 'react';
import { m, AnimatePresence } from '../motion-lite';
import { evaluate, fmt } from './parse';
import { OPS, runOp, type OpKey } from './ops';
import { Coins } from '../icons/Coins';
import { Receipt } from '../icons/Receipt';
import { Scale } from '../icons/Scale';
import { Minus } from '../icons/Minus';
import { LineChart } from '../icons/LineChart';
import { Sigma } from '../icons/Sigma';
import { Sparkles } from '../icons/Sparkles';
import { Clock } from '../icons/Clock';

/** One slim row: a small mark and the shortest name that still says what it is. */
const OP_LOOK: Record<OpKey, { short: string; icon: (p: { className?: string }) => React.ReactElement }> = {
  trade: { short: 'تجاري', icon: Coins },
  cash: { short: 'نقدي', icon: Receipt },
  tax: { short: 'ضريبة', icon: Scale },
  dep_straight: { short: 'قسط ثابت', icon: Minus },
  dep_declining: { short: 'متناقص', icon: LineChart },
  simple: { short: 'بسيطة', icon: Sigma },
  compound: { short: 'مركبة', icon: Sparkles },
  pv: { short: 'قيمة حالية', icon: Clock },
};
import { cn } from '../../lib/utils';

const KEYS: { k: string; label: string; tone?: 'op' | 'accent' | 'muted' }[] = [
  { k: '7', label: '٧' },
  { k: '8', label: '٨' },
  { k: '9', label: '٩' },
  { k: '/', label: '÷', tone: 'op' },
  { k: '4', label: '٤' },
  { k: '5', label: '٥' },
  { k: '6', label: '٦' },
  { k: '*', label: '×', tone: 'op' },
  { k: '1', label: '١' },
  { k: '2', label: '٢' },
  { k: '3', label: '٣' },
  { k: '-', label: '−', tone: 'op' },
  { k: '0', label: '٠' },
  { k: '.', label: '٫' },
  { k: '%', label: '٪', tone: 'op' },
  { k: '+', label: '+', tone: 'op' },
];

export function Calculator({ onClose }: { onClose: () => void }) {
  const [expr, setExpr] = useState('');
  const [panel, setPanel] = useState<OpKey | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [session, setSession] = useState<{ count: number; total: number }>({ count: 0, total: 0 });
  const [flash, setFlash] = useState(0);

  const typed = useMemo(() => evaluate(expr), [expr]);
  const op = panel ? OPS.find((o) => o.key === panel) ?? null : null;
  const opResult = panel ? runOp(panel, values) : null;

  const shown = panel && opResult && !opResult.error ? opResult : typed;
  const active = panel && opResult && !opResult.error;

  const press = (k: string) => {
    setPanel(null);
    setExpr((e) => (k === '%' ? e + '%' : e + k));
  };

  const clear = () => {
    setExpr('');
    setPanel(null);
    setValues({});
  };

  const back = () => setExpr((e) => e.slice(0, -1));

  const commit = () => {
    const value = shown.value;
    if (!Number.isFinite(value)) return;
    setSession((s) => ({ count: s.count + 1, total: s.total + value }));
    setFlash((f) => f + 1);
  };

  const debit = active && opResult ? Math.max(opResult.value, 0) : typed.debit;
  const credit = active && opResult ? Math.max(-(opResult.value ?? 0), 0) : typed.credit;
  const diff = debit - credit;
  const balanced = Math.abs(diff) < 0.005;

  return (
    <div className="flex max-h-[88svh] flex-col">
      {/* handle + close */}
      <div
        className="relative flex items-center justify-between px-3 pb-1 pt-2"
        onPointerDownCapture={(e) => e.stopPropagation()}
      >
        <span aria-hidden="true" className="h-9 w-9" />
        <span aria-hidden="true" className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-ivory/20" />
        <button
          type="button"
          onClick={onClose}
          onPointerDown={(e) => e.stopPropagation()}
          className="z-10 grid h-9 w-9 place-items-center rounded-full bg-tint/[0.07] text-[13px] text-ivory/60 transition-colors hover:bg-tint/[0.12] hover:text-ivory active:scale-95"
          aria-label="إغلاق الحاسبة"
        >
          ✕
        </button>
      </div>

      {/* display */}
      <div className="px-4 pb-2 pt-1">
        <input
          value={expr}
          onChange={(e) => {
            setPanel(null);
            setExpr(e.target.value);
          }}
          inputMode="text"
          placeholder="اكتب: ١٢٠٠٠ ناقص ١٠٪ خصم تجاري + ١٤٪ ضريبة"
          aria-label="الشاشة"
          className="w-full bg-transparent text-end font-display text-[15px] text-ivory/70 outline-none placeholder:text-ivory/25"
          dir="auto"
        />
        <m.p
          key={`${shown.value}-${flash}`}
          initial={{ opacity: 0.4, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="calc-display num mt-1 text-end font-display text-[40px] font-black leading-tight text-ivory"
        >
          {Number.isFinite(shown.value) ? fmt(shown.value) : '—'}
        </m.p>

        {/* the reading line */}
        <div className="mt-1 flex min-h-[18px] items-center justify-end gap-2">
          {shown.error ? (
            <span className="text-[11px] text-red-300">{shown.error}</span>
          ) : shown.reading ? (
            <>
              <span className="num text-[11.5px] text-lime-ink">{shown.reading.ratio}</span>
              <span className="text-[11px] text-ivory/45">{shown.reading.meaning}</span>
            </>
          ) : (
            <span className="text-[11px] text-ivory/30">{expr ? 'جاهز' : 'اكتب أو اضغط'}</span>
          )}
        </div>
      </div>

      {/* debit / credit strip */}
      <div className="mx-4 mb-2 grid grid-cols-4 gap-1.5 rounded-2xl bg-tint/[0.05] px-3 py-2">
        {[
          ['مدين', fmt(debit)],
          ['دائن', fmt(credit)],
          ['الفرق', fmt(Math.abs(diff))],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <p className="text-[9.5px] text-ivory/35">{label}</p>
            <p className="num truncate text-[12px] text-ivory/80">{value}</p>
          </div>
        ))}
        <div className="min-w-0 text-end">
          <p className="text-[9.5px] text-ivory/35">الحالة</p>
          <p className={cn('text-[11.5px] font-semibold', balanced ? 'text-lime-ink' : 'text-amber-300')}>
            {balanced ? 'متوازن' : `ناقص ${fmt(Math.abs(diff))}`}
          </p>
        </div>
      </div>

      {/* steps */}
      <div className="mx-4 mb-1.5 min-h-[34px] space-y-1">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.steps.slice(-3).map((s, i) => (
            <m.div
              key={`${s.label}-${i}-${s.value}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-baseline justify-between gap-3"
            >
              <span className="min-w-0 truncate text-[11px] text-ivory/50">{s.label}</span>
              <span className="num shrink-0 text-[11px] text-ivory/70" dir="ltr">{s.detail}</span>
            </m.div>
          ))}
        </AnimatePresence>
        {session.count > 0 ? (
          <p className="num pt-0.5 text-[10px] text-ivory/30">
            الجلسة: {session.count} عملية · الإجمالي {fmt(session.total)}
          </p>
        ) : null}
      </div>

      {/* modes: one slim row, always there, the active one carries the colour */}
      <div className="no-scrollbar -mx-0 mb-1.5 flex gap-0.5 overflow-x-auto px-3">
        {OPS.map((o) => {
          const look = OP_LOOK[o.key];
          const Icon = look.icon;
          const on = panel === o.key;
          return (
            <button
              key={o.key}
              type="button"
              onClick={() => {
                if (on) {
                  setPanel(null);
                  setValues({});
                } else {
                  setPanel(o.key);
                  setValues({});
                }
              }}
              aria-pressed={on}
              className={cn(
                'flex w-[58px] shrink-0 flex-col items-center gap-1 rounded-2xl py-1.5 transition-colors duration-200',
                on ? 'bg-lime/15 text-lime-ink' : 'text-ivory/40 active:bg-tint/[0.06]',
              )}
            >
              <Icon className={cn('h-[15px] w-[15px]', on ? 'text-lime-ink' : 'text-ivory/45')} />
              <span className="whitespace-nowrap text-[8.5px] leading-none">{look.short}</span>
            </button>
          );
        })}
      </div>

      {/* the open mode's inputs sit right under the strip */}
      <AnimatePresence mode="wait" initial={false}>
        {op ? (
          <m.div
            key={op.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22 }}
            className="mx-4 mb-1.5 rounded-2xl bg-tint/[0.05] p-2.5"
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11.5px] text-ivory/70">{op.label}</p>
              <button type="button" onClick={() => { setPanel(null); setValues({}); }} className="text-[10.5px] text-ivory/40 hover:text-ivory">
                رجوع
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {op.fields.map((f) => (
                <label key={f.key} className="block">
                  <span className="mb-1 block text-[9.5px] text-ivory/35">
                    {f.label}
                    {f.suffix ? ` ${f.suffix}` : ''}
                  </span>
                  <input
                    value={values[f.key] ?? ''}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value.replace(/[^\d.]/g, '') }))}
                    inputMode="decimal"
                    dir="ltr"
                    className="num h-9 w-full rounded-xl bg-tint/[0.07] px-3 text-end text-[12.5px] text-ivory outline-none focus:bg-tint/[0.1]"
                  />
                </label>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (opResult && !opResult.error) {
                    setExpr(fmt(opResult.value));
                    setPanel(null);
                    setValues({});
                    setSession((s) => ({ count: s.count + 1, total: s.total + opResult.value }));
                  }
                }}
                className="h-9 flex-1 rounded-xl bg-lime text-[11.5px] font-bold text-obsidian"
              >
                استخدم الناتج
              </button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>

      {/* keypad */}
      <div className="grid grid-cols-4 gap-1.5 px-4 pb-3">
        {KEYS.map((key) => (
          <button
            key={key.k}
            type="button"
            onClick={() => press(key.k)}
            className={cn(
              'h-11 rounded-2xl text-[16px] font-semibold transition-colors active:scale-[0.97]',
              key.tone === 'op' ? 'bg-tint/[0.09] text-lime-ink' : 'bg-tint/[0.06] text-ivory/85',
            )}
          >
            {key.label}
          </button>
        ))}
        <button type="button" onClick={clear} className="h-11 rounded-2xl bg-tint/[0.06] text-[12px] text-ivory/55">
          مسح
        </button>
        <button type="button" onClick={back} className="h-11 rounded-2xl bg-tint/[0.06] text-[12px] text-ivory/55">
          ⌫
        </button>
        <button
          type="button"
          onClick={commit}
          className="col-span-2 h-11 rounded-2xl bg-lime text-[13px] font-bold text-obsidian active:scale-[0.98]"
        >
          = أضف للجلسة
        </button>
      </div>
    </div>
  );
}
