import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { Mark } from '@/components/seal';
import { SanadNav } from '@/components/sanad-nav';
import { ListCard, Screen, ar, nameInk, readInset, readState } from '@/components/sanad/ui';
import { PERM_LABELS } from '@/lib/admin-perms-shared';

export const metadata: Metadata = { title: 'الأدمن', robots: { index: false } };

/* The two tiers, on one page.
   The owner is not editable and cannot be demoted; a limited admin gets exactly
   the five switches below, one at a time, from this page. The note under the
   switches is not decoration: the same five flags are read by the server on every
   request (src/lib/admin-perms.ts, adminCan), so a hidden button and a refused
   request are the same answer. */

function Switch({ on, locked }: { on: boolean; locked?: boolean }) {
  return (
    <span className="relative inline-flex shrink-0 items-center"
      style={{
        width: 'var(--switch-w)', height: 'var(--switch-h)', borderRadius: 'var(--r-pill)',
        background: locked ? 'rgba(255,255,255,.06)' : on ? 'hsl(var(--accent))' : 'rgba(255,255,255,.14)',
        justifyContent: on ? 'flex-end' : 'flex-start', padding: '3px',
      }} aria-hidden>
      <span className="rounded-full" style={{ width: 'var(--switch-knob)', height: 'var(--switch-knob)', background: locked ? 'rgba(255,255,255,.35)' : '#FFFFFF' }} />
    </span>
  );
}

export default async function Admins({ searchParams }: {
  searchParams: Promise<{ state?: string; edit?: string; role?: string; perms?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const limitedViewer = sp.role === 'limited';
  const editing = sp.edit === '1';
  const granted = new Set((sp.perms ?? 'materials,exams').split(',').filter(Boolean));

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise flex items-baseline justify-between">
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الأدمن</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{ar(2)} أدمن</span>
        </div>

        {limitedViewer ? (
          <div className="ref-rise ref-rise-2 mt-[var(--sp-4)]"
            style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
            <div className="flex items-center" style={{ gap: 'var(--sp-3)' }}>
              <span className="grid shrink-0 place-items-center rounded-full"
                style={{ width: 'var(--row-obj)', height: 'var(--row-obj)', background: 'rgba(255,255,255,.06)', color: 'hsl(var(--muted-foreground))' }}>
                <Lock size={18} strokeWidth={2} />
              </span>
              <div>
                <p className="type-title" style={{ color: '#FFFFFF' }}>الصفحة دي للأدمن الأعلى</p>
                <p className="type-caption mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>صلاحياتك محددة، ومش بتقدر تفتح صلاحيات حد.</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="ref-rise ref-rise-2 mt-[var(--sp-4)]"
              style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-card)', padding: 'var(--sp-4)' }}>
              <div className="flex items-center" style={{ gap: 'var(--sp-4)' }}>
                <span className="grid shrink-0 place-items-center rounded-full"
                  style={{ width: 'var(--avatar)', height: 'var(--avatar)', background: '#232326', color: 'hsl(var(--accent))' }}>
                  <Mark size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="type-title truncate" style={{ color: '#FFFFFF' }}>أحمد كيوان</p>
                  <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>أدمن أعلى · كل الصلاحيات</p>
                </div>
                <span className="type-micro shrink-0 rounded-[var(--r-pill)]"
                  style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(49,108,241,.18)', border: '1px solid rgba(49,108,241,.5)', color: '#C9D8FF' }}>
                  أنت
                </span>
              </div>
              <p className="type-micro mt-[var(--sp-3)]" style={{ color: 'rgba(255,255,255,.42)' }}>
                صلاحياتك مش ممكن تتقفل، ومفيش حد يقدر يشيلها منك.
              </p>
            </div>

            <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--section-gap)' }}>
              <div className="flex items-baseline justify-between">
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>أدمن أصغر</h2>
                <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{ar(1)} واحد</span>
              </div>
              <div style={{ marginTop: 'var(--sp-3)' }}>
                {state === 'error' ? (
                  <div style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
                    <p className="type-body" style={{ color: 'hsl(var(--muted-foreground))' }}>مش قادر أجيب القايمة دلوقتي.</p>
                  </div>
                ) : (
                  <ListCard>
                    <Link href={`/preview/admin/admins?edit=1&perms=${[...granted].join(',')}`} className="flex w-full items-center text-start"
                      style={{ padding: 'var(--sp-4) var(--card-pad)', gap: 'var(--sp-3)', minHeight: 'var(--row-h-sm)' }}>
                      <span className="grid shrink-0 place-items-center rounded-[var(--r-tile)]"
                        style={{ width: 'var(--row-obj)', height: 'var(--row-obj)', background: '#2B2B2B', color: '#FFFFFF' }}>
                        <ShieldCheck size={18} strokeWidth={2} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="type-body block truncate" style={nameInk}>أدمن ١</span>
                        <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          {PERM_LABELS.filter((p) => granted.has(p.key)).map((p) => p.label).join(' · ') || 'مفيش صلاحيات'}
                        </span>
                      </span>
                      <ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />
                    </Link>
                  </ListCard>
                )}
              </div>
            </div>

            {editing && (
              <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
                <div className="flex items-baseline justify-between">
                  <h2 className="type-heading" style={{ color: '#FFFFFF' }}>صلاحيات أدمن ١</h2>
                  <Link href="/preview/admin/admins" className="type-caption" style={{ color: 'hsl(var(--accent))' }}>إغلاق</Link>
                </div>

                <div style={{ marginTop: 'var(--sp-3)', background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
                  {PERM_LABELS.map((p, i) => {
                    const on = granted.has(p.key);
                    const ownerOnly = p.key === 'attempts';
                    return (
                      <div key={p.key} className="flex items-start"
                        style={{ padding: 'var(--sp-4) var(--card-pad)', gap: 'var(--sp-4)', borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,.07)' }}>
                        <div className="min-w-0 flex-1">
                          <p className="type-body flex items-center" style={{ ...nameInk, gap: 'var(--sp-2)' }}>
                            {p.label}
                            {ownerOnly && <Lock size={13} strokeWidth={2.4} style={{ color: 'rgba(255,255,255,.4)' }} />}
                          </p>
                          <p className="type-micro mt-[var(--sp-1)]" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.55 }}>{p.hint}</p>
                        </div>
                        <Link href={`/preview/admin/admins?edit=1&perms=${on ? [...granted].filter((k) => k !== p.key).join(',') : [...granted, p.key].join(',')}`}
                          aria-label={`${p.label}: ${on ? 'مفتوح' : 'مقفول'}`}>
                          <Switch on={on} locked={ownerOnly && !on} />
                        </Link>
                      </div>
                    );
                  })}
                </div>

                <p className="type-micro mt-[var(--sp-3)]" style={{ color: 'rgba(255,255,255,.42)', lineHeight: 1.6 }}>
                  التغيير بيتنفذ على السيرفر في نفس اللحظة: كل طلب بيتأكد من الصلاحية قبل ما يشتغل، فمفيش زرار مخفي بس.
                </p>

                <div className="mt-[var(--sp-4)] space-y-[var(--sp-2)]">
                  <Link href="/preview/admin/admins" className="type-title flex items-center justify-center rounded-[var(--r-pill)]"
                    style={{ height: 'var(--btn-h)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
                    احفظ الصلاحيات
                  </Link>
                  <Link href="/preview/admin/admins" className="type-caption flex items-center justify-center rounded-[var(--r-pill)]"
                    style={{ height: 'var(--btn-h)', border: '1px solid rgba(240,72,79,.34)', color: '#FF9A9D' }}>
                    وقّف الأدمن
                  </Link>
                </div>
              </div>
            )}

            {!editing && (
              <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-5)' }}>
                <Link href="/preview/admin/admins?edit=1" className="type-title flex items-center justify-center rounded-[var(--r-pill)]"
                  style={{ height: 'var(--btn-h)', gap: 'var(--sp-2)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
                  <UserPlus size={18} strokeWidth={2.4} />
                  ضيف أدمن أصغر
                </Link>
              </div>
            )}
          </>
        )}

        <SanadNav active="الأدمن" area="admin" />
      </Screen>
    </div>
  );
}
