import Link from 'next/link';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { formatDateTime } from '../../../lib/format';
import { markAllRead } from './actions';
import { Bell } from '../../../components/icons/Bell';
import { PushToggle } from '../../../components/push-toggle';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const user = await requireUser();
  const rows = await q<{ id: string; title: string; body: string | null; read_at: string | null; created_at: string }>(
    `select id, title, body, read_at::text as read_at, created_at::text as created_at
       from commerce.notifications where user_id = $1 order by created_at desc limit 60`,
    [user.id],
  );
  const unread = rows.filter((r) => !r.read_at).length;

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-[10.5px] text-lime-ink">كل جديد</p>
          <h1 className="heading-glow mt-1 font-display text-[26px] font-black text-ivory">الإشعارات</h1>
        </div>
        {unread > 0 ? (
          <form action={markAllRead}>
            <button type="submit" className="text-[11.5px] text-lime-ink hover:underline">تحديد الكل كمقروء</button>
          </form>
        ) : null}
      </div>

      <div className="glass mt-5 rounded-[22px] px-4 py-3.5">
        <PushToggle variant="switch" />
      </div>

      {rows.length === 0 ? (
        <div className="glass-soft mt-6 rounded-[24px] px-5 py-10 text-center">
          <Bell className="mx-auto h-6 w-6 text-ivory/25" strokeWidth={1.6} />
          <p className="mt-3 text-[13px] text-ivory/60">مفيش إشعارات لسه.</p>
          <p className="mt-1 text-[11.5px] text-ivory/35">أول ما تنزل محاضرة أو ملخص أو اختبار، هتلاقيه هنا.</p>
        </div>
      ) : (
        <ul className="cv-auto mt-6 space-y-2">
          {rows.map((n) => (
            <li key={n.id} className={`glass rounded-[20px] px-4 py-3.5 ${n.read_at ? 'opacity-70' : ''}`}>
              <div className="flex items-center gap-2">
                {!n.read_at ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lime" /> : null}
                <p className="min-w-0 flex-1 text-[12.5px] font-semibold text-ivory">{n.title}</p>
                <span className="num shrink-0 text-[10px] text-ivory/35">{formatDateTime(n.created_at)}</span>
              </div>
              {n.body ? <p className="mt-1 text-[11.5px] leading-6 text-soft">{n.body}</p> : null}
            </li>
          ))}
        </ul>
      )}

      <Link href="/home" className="mt-8 inline-block text-[11.5px] text-ivory/45 hover:text-ivory">
        رجوع للرئيسية
      </Link>
    </div>
  );
}
