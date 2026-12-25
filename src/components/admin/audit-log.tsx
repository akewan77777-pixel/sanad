'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { cn } from '../../lib/utils';
import { KIND_META, metaLabel, type ActionKind } from '../../lib/audit-labels';
import { filterAuditAction, type AuditRow } from '../../app/admin/audit/actions';
import { Search } from '../icons/Search';
import { Clock } from '../icons/Clock';
import { ShieldCheck } from '../icons/ShieldCheck';
import { ScrollText } from '../icons/ScrollText';
import { BookOpen } from '../icons/BookOpen';
import { ClipboardCheck } from '../icons/ClipboardCheck';
import { Users } from '../icons/Users';
import { Settings } from '../icons/Settings';
import { Trash } from '../icons/Trash';
import { X } from '../icons/X';
import { ChevronLeft } from '../icons/ChevronLeft';
import { Loader2 } from '../icons/Loader2';

const KIND_ICON: Record<ActionKind, (p: { className?: string }) => React.ReactElement> = {
  auth: ShieldCheck,
  content: BookOpen,
  exam: ClipboardCheck,
  people: Users,
  system: Settings,
  danger: Trash,
};

const KINDS: { value: string; label: string }[] = [
  { value: '', label: 'كل الأنواع' },
  { value: 'auth', label: 'دخول وحساب' },
  { value: 'content', label: 'محتوى ومناهج' },
  { value: 'exam', label: 'اختبارات وتصحيح' },
  { value: 'people', label: 'طلبة' },
  { value: 'system', label: 'النظام والإعدادات' },
  { value: 'danger', label: 'حذف ومسح' },
];

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

/**
 * كل التواريخ بتتكتب بتوقيت القاهرة وبنفس الصيغة على السيرفر وفي المتصفح —
 * من غير كده السيرفر (UTC) والمتصفح (توقيت الجهاز) بيكتبوا نصوص مختلفة،
 * وده اللي كان بيعمل hydration mismatch (React #418) في صفحة السجل.
 */
const TZ = 'Africa/Cairo';

function cairoDay(iso: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = cairoDay(new Date().toISOString());
  const day = cairoDay(iso);
  if (day === today) return 'النهارده';
  const yesterday = cairoDay(new Date(Date.now() - 86_400_000).toISOString());
  if (day === yesterday) return 'أمس';
  return new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

function timeOf(iso: string) {
  return new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

function fullDate(iso: string) {
  return new Intl.DateTimeFormat('ar-EG', {
    timeZone: TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(iso));
}

/** Values a person reads, not the codes and byte counts we store. */
function prettyValue(key: string, raw: unknown): string {
  if (key === 'role') {
    if (raw === 'student') return 'طالب';
    if (raw === 'admin') return 'إدارة';
  }
  if (key === 'bytes' || key === 'size') {
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) {
      if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} م.ب`;
      if (n >= 1024) return `${Math.round(n / 1024)} ك.ب`;
      return `${n} بايت`;
    }
  }
  return String(raw);
}

/** Flat rows for the panel: one level of nesting becomes `label · key` rows. */
function metaEntries(meta: Record<string, unknown> | null) {
  if (!meta || typeof meta !== 'object') return [];
  const out: { key: string; label: string; value: string }[] = [];
  for (const [k, v] of Object.entries(meta)) {
    if (v === null || v === undefined || v === '') continue;
    if (typeof v === 'object' && !Array.isArray(v)) {
      for (const [ik, iv] of Object.entries(v as Record<string, unknown>)) {
        if (iv === null || iv === undefined || iv === '') continue;
        out.push({ key: `${k}.${ik}`, label: `${metaLabel(k)} · ${metaLabel(ik)}`, value: prettyValue(ik, iv) });
      }
      continue;
    }
    out.push({ key: k, label: metaLabel(k), value: Array.isArray(v) ? v.join(' · ') : prettyValue(k, v) });
  }
  return out.slice(0, 16);
}

/** The one-line summary in the table never shows raw JSON. */
function summaryOf(row: AuditRow) {
  const parts = metaEntries(row.meta)
    .filter((m) => m.value.length <= 40 && !m.value.startsWith('{') && !m.value.startsWith('['))
    .slice(0, 2)
    .map((m) => `${m.label}: ${m.value}`);
  return parts.join(' · ') || row.entity_label;
}

export function AuditLog({
  initial,
  actors,
  initialTerm = '',
}: {
  initial: AuditRow[];
  actors: { id: string; name: string; phone: string }[];
  initialTerm?: string;
}) {
  const [rows, setRows] = useState<AuditRow[]>(initial);
  const [term, setTerm] = useState(initialTerm);
  const [kind, setKind] = useState('');
  const [actorId, setActorId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, start] = useTransition();
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState<AuditRow | null>(null);
  const first = useRef(true);

  const filtered = term || kind || actorId || from || to;

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      start(async () => {
        try {
          const next = await filterAuditAction({ term, kind, actorId, from, to });
          setRows(next);
          setTouched(true);
        } catch {
          /* keep what is on screen */
        }
      });
    }, 240);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, kind, actorId, from, to]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const groups = useMemo(() => {
    const map = new Map<string, AuditRow[]>();
    for (const row of rows) {
      const k = dayKey(row.created_at);
      const list = map.get(k);
      if (list) list.push(row);
      else map.set(k, [row]);
    }
    return Array.from(map.entries());
  }, [rows]);

  function clearAll() {
    setTerm('');
    setKind('');
    setActorId('');
    setFrom('');
    setTo('');
  }

  const fieldClass =
    'h-10 w-full min-w-0 rounded-2xl bg-tint/[0.06] px-3.5 text-[12px] text-ivory placeholder:text-ivory/30 focus:bg-tint/[0.09] focus:outline-none';

  return (
    <div>
      {/* filters */}
      <div className="glass sticky top-2 z-20 rounded-[22px] p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory/30" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="ابحث باسم المستخدم أو رقمه أو نوع الإجراء"
            className={cn(fieldClass, 'h-11 pe-10 text-[13px]')}
          />
        </div>
        <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1">
          {KINDS.map((k) => {
            const active = kind === k.value;
            const Icon = k.value ? KIND_ICON[k.value as ActionKind] : ScrollText;
            return (
              <button
                key={k.value || 'all'}
                type="button"
                onClick={() => setKind(k.value)}
                aria-pressed={active}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] transition-colors',
                  active ? 'border-lime/40 bg-lime/15 text-ivory' : 'border-ivory/10 bg-tint/[0.04] text-ivory/55 hover:text-ivory/80',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {k.label}
              </button>
            );
          })}
        </div>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select value={actorId} onChange={(e) => setActorId(e.target.value)} className={cn(fieldClass, 'appearance-none')}>
            <option value="" className="bg-obsidian">
              كل المستخدمين
            </option>
            {actors.map((a) => (
              <option key={a.id} value={a.id} className="bg-obsidian">
                {a.name}
              </option>
            ))}
          </select>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={cn(fieldClass, 'num')} aria-label="من تاريخ" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={cn(fieldClass, 'num')} aria-label="إلى تاريخ" />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="num text-[10.5px] text-ivory/40">
            {busy ? 'بندوّر…' : `${rows.length} إجراء${filtered ? ' مطابق' : ''}`}
          </p>
          {filtered ? (
            <button type="button" onClick={clearAll} className="text-[10.5px] text-lime-ink hover:underline">
              امسح الفلاتر
            </button>
          ) : null}
        </div>
      </div>

      {/* loading */}
      {busy && rows.length === 0 ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass h-[68px] animate-pulse rounded-[20px] opacity-60" />
          ))}
        </div>
      ) : null}

      {/* empty / no results */}
      {!busy && rows.length === 0 ? (
        <div className="glass mt-4 rounded-[24px] px-5 py-10 text-center">
          <ScrollText className="mx-auto h-7 w-7 text-ivory/25" />
          <p className="mt-3 text-[13px] font-semibold text-ivory/80">{filtered ? 'مفيش نتائج مطابقة' : 'لسه مفيش إجراءات مسجّلة'}</p>
          <p className="mt-1 text-[11.5px] text-ivory/45">
            {filtered ? 'جرّب كلمة تانية أو وسّع المدة الزمنية.' : 'أول ما يحصل إجراء إداري أو دخول، هيظهر هنا.'}
          </p>
          {filtered ? (
            <button type="button" onClick={clearAll} className="mt-3 rounded-full bg-tint/[0.08] px-4 py-1.5 text-[11px] text-ivory/80">
              امسح الفلاتر
            </button>
          ) : null}
        </div>
      ) : null}

      {/* grouped log */}
      <div className="mt-4 space-y-5">
        {groups.map(([day, list]) => (
          <section key={day}>
            <header className="mb-2 flex items-center gap-2 px-1">
              <span className="text-[11px] font-semibold tracking-wide text-ivory/55">{dayLabel(list[0].created_at)}</span>
              <span className="h-px flex-1 bg-ivory/[0.08]" />
              <span className="num text-[10px] text-ivory/30">{list.length}</span>
            </header>

            {/* desktop table */}
            <div className="glass hidden overflow-hidden rounded-[22px] md:block">
              <table className="w-full text-right">
                <thead>
                  <tr className="border-b border-ivory/[0.07] text-[10px] tracking-[0.1em] text-ivory/35">
                    <th className="px-4 py-2.5 font-normal">الإجراء</th>
                    <th className="px-3 py-2.5 font-normal">المستخدم</th>
                    <th className="px-3 py-2.5 font-normal">الهاتف</th>
                    <th className="px-3 py-2.5 font-normal">التاريخ والوقت</th>
                    <th className="px-3 py-2.5 font-normal">التفاصيل</th>
                    <th className="w-8 px-2 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {list.map((row) => {
                    const meta = KIND_META[row.kind as ActionKind] ?? KIND_META.system;
                    const Icon = KIND_ICON[row.kind as ActionKind] ?? Settings;
                    const summary = summaryOf(row);
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setOpen(row)}
                        className="cursor-pointer border-b border-ivory/[0.04] text-[11.5px] transition-colors last:border-0 hover:bg-tint/[0.04]"
                      >
                        <td className="px-4 py-2.5">
                          <span className="flex items-center gap-2">
                            <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full border', meta.tone)}>
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="text-ivory/85">{row.label}</span>
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-ivory/70">{row.actor_name ?? '—'}</td>
                        <td className="num px-3 py-2.5 text-ivory/45" dir="ltr">
                          {row.actor_phone ?? '—'}
                        </td>
                        <td className="num px-3 py-2.5 text-ivory/45">{timeOf(row.created_at)}</td>
                        <td className="max-w-[240px] truncate px-3 py-2.5 text-ivory/40">{summary}</td>
                        <td className="px-2 py-2.5">
                          <ChevronLeft className="h-3.5 w-3.5 text-ivory/25" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* mobile cards */}
            <ul className="space-y-2 md:hidden">
              {list.map((row) => {
                const meta = KIND_META[row.kind as ActionKind] ?? KIND_META.system;
                const Icon = KIND_ICON[row.kind as ActionKind] ?? Settings;
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => setOpen(row)}
                      className="glass w-full rounded-[20px] px-3.5 py-3 text-right transition-transform active:scale-[0.99]"
                    >
                      <span className="flex items-start gap-2.5">
                        <span className={cn('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border', meta.tone)}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12.5px] font-semibold text-ivory">{row.label}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-ivory/50">
                            {row.actor_name ?? '—'}
                            {row.actor_phone ? ` · ${row.actor_phone}` : ''}
                          </span>
                        </span>
                        <span className="num shrink-0 text-[10.5px] text-ivory/35">{timeOf(row.created_at)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {/* details */}
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-obsidian/70 px-3 pb-4 pt-20 backdrop-blur-sm md:items-center md:pb-0" onClick={() => setOpen(null)}>
          <div
            className="glass max-h-[68vh] w-full max-w-[560px] overflow-y-auto rounded-[24px] p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px]', (KIND_META[open.kind as ActionKind] ?? KIND_META.system).tone)}>
                  {(() => {
                    const Icon = KIND_ICON[open.kind as ActionKind] ?? Settings;
                    return <Icon className="h-3 w-3" />;
                  })()}
                  {(KIND_META[open.kind as ActionKind] ?? KIND_META.system).label}
                </span>
                <h3 className="mt-2 text-[16px] font-black text-ivory">{open.label}</h3>
                <p className="num mt-1 text-[10.5px] text-ivory/35" dir="ltr">
                  {open.action}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(null)} aria-label="إغلاق" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint/[0.08] text-ivory/70">
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2 text-[12px]">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-tint/[0.03] px-3 py-2">
                <dt className="text-ivory/45">مين</dt>
                <dd className="text-ivory/85">{open.actor_name ?? 'غير معروف'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-tint/[0.03] px-3 py-2">
                <dt className="text-ivory/45">الهاتف</dt>
                <dd className="num text-ivory/85" dir="ltr">
                  {open.actor_phone ?? '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-tint/[0.03] px-3 py-2">
                <dt className="text-ivory/45">إمتى</dt>
                <dd className="num text-ivory/85">{fullDate(open.created_at)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-tint/[0.03] px-3 py-2">
                <dt className="text-ivory/45">على إيه</dt>
                <dd className="text-ivory/85">
                  {open.entity_label}
                  {open.entity_id ? <span className="num ms-1 text-[10px] text-ivory/35">{open.entity_id.slice(0, 8)}</span> : null}
                </dd>
              </div>
              {open.ip ? (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-tint/[0.03] px-3 py-2">
                  <dt className="text-ivory/45">العنوان</dt>
                  <dd className="num text-ivory/70" dir="ltr">
                    {open.ip}
                  </dd>
                </div>
              ) : null}
            </dl>

            {metaEntries(open.meta).length ? (
              <div className="mt-4">
                <p className="mb-1.5 text-[11px] font-semibold text-ivory/55">تفاصيل العملية</p>
                <ul className="space-y-1">
                  {metaEntries(open.meta).map((m) => (
                    <li key={m.key} className="flex items-start justify-between gap-3 rounded-xl bg-tint/[0.03] px-3 py-1.5 text-[11.5px]">
                      <span className="text-ivory/45">{m.label}</span>
                      <span className="min-w-0 break-words text-end text-ivory/80">{m.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="mt-4 flex items-center gap-1.5 text-[10px] text-ivory/25">
              <Clock className="h-3 w-3" /> السجل للقراءة فقط — مفيش إجراء هنا بيغيّر أي بيانات.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
