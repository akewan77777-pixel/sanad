'use client';

import { useState, useTransition } from 'react';
import { revokeSession } from '../app/(app)/settings/actions';
import type { DeviceKind } from '../lib/device';
import { AnimatedDeleteButton } from './animated-delete';

export type SessionCard = {
  id: string;
  label: string;
  kind: DeviceKind;
  lastSeen: string;
  lastSeenExact: string;
  isCurrent: boolean;
  ip: string | null;
  userAgent: string | null;
};

function DeviceIcon({ kind }: { kind: DeviceKind }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (kind === 'mobile') {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" {...common}>
        <rect x="7" y="2.5" width="10" height="19" rx="2.4" />
        <path d="M10.6 18.4h2.8" />
      </svg>
    );
  }
  if (kind === 'tablet') {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" {...common}>
        <rect x="4.5" y="3" width="15" height="18" rx="2.4" />
        <path d="M10.8 18.2h2.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" {...common}>
      <rect x="2.8" y="4" width="18.4" height="12" rx="2" />
      <path d="M9 20h6M12 16v4" />
    </svg>
  );
}

/** One card per open session: readable device, last activity, quiet end action with confirmation. */
export function SessionList({ sessions }: { sessions: SessionCard[] }) {
  const [rows, setRows] = useState(sessions);
  const [details, setDetails] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const end = (id: string) =>
    new Promise<void>((resolve) => {
      setError(null);
      const body = new FormData();
      body.append('sessionId', id);
      startTransition(async () => {
        try {
          await revokeSession(body);
          setRows((list) => list.filter((row) => row.id !== id));
        } catch {
          setError('مقدرناش نقفل الجلسة دي، جرّب تاني.');
        }
        resolve();
      });
    });

  if (rows.length === 0) {
    return <p className="mt-4 rounded-2xl bg-tint/[0.04] px-4 py-5 text-center text-[12px] text-muted">مفيش جلسات تانية مفتوحة.</p>;
  }

  return (
    <div className="mt-4 space-y-2">
      {rows.map((s) => (
        <div
          key={s.id}
          className={`rounded-[20px] border p-3 transition-colors ${
            s.isCurrent
              ? 'border-lavender/35 bg-gradient-to-l from-lavender/[0.10] to-transparent'
              : 'border-tint/10 bg-tint/[0.03]'
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] ${
                s.isCurrent ? 'sand-sculpt text-white' : 'bg-tint/[0.07] text-ivory/70'
              }`}
            >
              <DeviceIcon kind={s.kind} />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="truncate text-[13px] font-semibold text-ivory">{s.label}</p>
                {s.isCurrent ? (
                  <span className="rounded-full bg-lavender/20 px-2 py-0.5 text-[9.5px] font-bold text-lavender">الجلسة الحالية</span>
                ) : null}
              </div>
              <p className="mt-1 text-[11px] text-muted">آخر نشاط {s.lastSeen}</p>

              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDetails((v) => (v === s.id ? null : s.id))}
                  className="text-[10.5px] text-ivory/45 underline decoration-dotted underline-offset-2 hover:text-ivory/70"
                >
                  {details === s.id ? 'إخفاء التفاصيل' : 'تفاصيل'}
                </button>

                {!s.isCurrent ? <AnimatedDeleteButton onConfirm={() => end(s.id)} label="إنهاء الجلسة" /> : null}
              </div>

              {details === s.id ? (
                <dl className="mt-2.5 space-y-1 rounded-2xl bg-tint/[0.04] px-3 py-2 text-[10.5px] text-muted">
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-ivory/40">IP</dt>
                    <dd className="num min-w-0 break-all" dir="ltr">{s.ip ?? '—'}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-ivory/40">المتصفح</dt>
                    <dd className="min-w-0 break-words" dir="ltr">{s.userAgent ?? '—'}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-ivory/40">آخر نشاط</dt>
                    <dd className="min-w-0">{s.lastSeenExact}</dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </div>
        </div>
      ))}
      {error ? <p className="text-[11px] text-red-500 dark:text-red-300">{error}</p> : null}
    </div>
  );
}
