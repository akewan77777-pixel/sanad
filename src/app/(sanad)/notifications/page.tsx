import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { formatDateTime } from '../../../lib/format';
import { markAllRead } from '@/app/(app)/notifications/actions';
import { PushToggle } from '../../../components/push-toggle';
import { SanadNav } from '../../../components/sanad-nav';
import { SanadHeader } from '../../../components/sanad-header';
import { Empty, Screen } from '../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

/* الإشعارات — presentation only. Same query (sixty newest for this student),
   same mark-all-read action, same push switch. Unread keeps its dot and its
   brighter ink; read ones step back instead of disappearing. */
export default async function NotificationsPage() {
  const user = await requireUser();
  const rows = await q<{ id: string; title: string; body: string | null; read_at: string | null; created_at: string }>(
    `select id, title, body, read_at::text as read_at, created_at::text as created_at
       from commerce.notifications where user_id = $1 order by created_at desc limit 60`,
    [user.id],
  );
  const unread = rows.filter((r) => !r.read_at).length;

  const line = rows.length === 0
    ? 'مفيش إشعارات لسه'
    : unread === 0
      ? `${new Intl.NumberFormat('ar-EG').format(rows.length)} إشعار، كله مقروء`
      : `${new Intl.NumberFormat('ar-EG').format(unread)} جديد من ${new Intl.NumberFormat('ar-EG').format(rows.length)}`;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise"><SanadHeader line={line} /></div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الإشعارات</h1>
          {unread > 0 && (
            <form action={markAllRead}>
              <button type="submit" className="type-caption" style={{ color: 'hsl(var(--accent))' }}>اقرا الكل</button>
            </form>
          )}
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
          <div style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--sp-3) var(--card-pad)' }}>
            <PushToggle variant="switch" />
          </div>
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-4)' }}>
          {rows.length === 0 ? (
            <Empty title="مفيش إشعارات" body="أول ما تنزل محاضرة أو ملخص أو اختبار، هتلاقي إشعار هنا." />
          ) : (
            <div className="overflow-hidden divide-y divide-[rgba(255,255,255,.07)]"
              style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
              {rows.map((n, i) => (
                <div key={n.id} className="flex items-start"
                  style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)', opacity: n.read_at ? 0.62 : 1 }}>
                  <span className="shrink-0 rounded-full" aria-hidden
                    style={{ width: 'var(--dot)', height: 'var(--dot)', marginTop: 'var(--sp-2)', background: n.read_at ? 'transparent' : 'hsl(var(--accent))' }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between" style={{ gap: 'var(--sp-3)' }}>
                      <p className="type-body truncate" style={{ color: '#FFFFFF', fontWeight: n.read_at ? 400 : 700, fontFamily: n.read_at ? undefined : "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>
                        {n.title}
                      </p>
                      <span className="type-micro shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }}>{formatDateTime(n.created_at)}</span>
                    </div>
                    {n.body && (
                      <p className="type-caption mt-1" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.55 }}>{n.body}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <SanadNav active="الإشعارات" />
      </Screen>
    </div>
  );
}
