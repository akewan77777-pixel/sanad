import { BRAND } from '@/lib/brand';
import Link from 'next/link';
import { Bell, ChevronLeft, CircleHelp } from 'lucide-react';
import { Mark } from '../../../components/seal';
import { SanadNav } from '../../../components/sanad-nav';
import { requireUser } from '../../../lib/session';
import { announcementsFeed, continueWatching, studentOverview } from '../../../lib/queries';
import { displayName, formatDate, percent } from '../../../lib/format';
import { one, q } from '../../../lib/db';

export const dynamic = 'force-dynamic';

/* ─────────────────────────────────────────────────────────────────────────────
   الرئيسية — the student's first screen, in the measured system.
   Presentation only: every number on this page comes from the same queries the
   previous page called (studentOverview, continueWatching, announcementsFeed,
   the unread count and the absence check). Nothing here invents a figure.
   ───────────────────────────────────────────────────────────────────────────── */

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (n: number) => String(n).replace(/\d/g, (d) => AR[Number(d)]);

const nameInk = {
  color: '#FFFFFF',
  fontWeight: 700,
  fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif",
} as const;

function Obj({ name, size = 'var(--object)' }: { name: string; size?: string }) {
  return (
    <span className="sanad-object shrink-0 select-none" aria-hidden
      style={{ width: size, height: size, ['--obj' as string]: `url(/icons/${name}.webp)` }} />
  );
}

function Arrow({ ink = 'var(--disc-dark-ink)' }: { ink?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth="1.7" strokeLinecap="square"
      style={{ width: 'var(--arrow)', height: 'var(--arrow)' }}>
      <path d="M6.5 17.5 17.5 6.5" />
      <path d="M8 6.5h9.5V16" />
    </svg>
  );
}

function StatCard({ label, figure, icon, accent, href }: { label: string; figure: string; icon: string; accent?: boolean; href: string }) {
  return (
    <Link href={href}
      className={'sanad-card flex flex-col justify-between ' + (accent ? 'sanad-card-blue' : 'sanad-card-dark')}
      style={{ height: 'var(--card-h)', padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)' }}>
      <div className="flex items-start justify-between">
        <Obj name={icon} />
        <span className="grid place-items-center rounded-full"
          style={{ width: 'var(--disc)', height: 'var(--disc)', background: accent ? 'var(--disc-blue)' : 'var(--disc-dark)' }}>
          <Arrow ink={accent ? 'var(--disc-blue-ink)' : 'var(--disc-dark-ink)'} />
        </span>
      </div>
      <div>
        <p className="type-body" style={{ color: 'rgba(255,255,255,.86)' }}>{label}</p>
        <p className="type-display mt-0.5" style={{ color: '#FFFFFF' }}><span className="sanad-fig">{figure}</span></p>
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const user = await requireUser();
  const [stats, cont, feed, bell, seen] = await Promise.all([
    studentOverview(user.id),
    continueWatching(user.id),
    announcementsFeed(user.id, 4),
    one<{ n: string }>(`select count(*)::text as n from commerce.notifications where user_id = $1 and read_at is null`, [user.id]).catch(() => null),
    one<{ days: string | null }>(
      `select floor(extract(epoch from (now() - max(last_seen_at))) / 86400)::text as days
         from commerce.sessions where user_id = $1 and last_seen_at < now() - interval '10 minutes'`,
      [user.id],
    ).catch(() => null),
  ]);
  const awayDays = Number(seen?.days ?? 0);
  const unread = Number(bell?.n ?? 0);
  const firstName = displayName(user.full_name);

  const opened = Math.min(stats.materialsOpened, stats.materials);
  const tried = Math.min(stats.attempts, stats.exams);
  const totalUnits = stats.lessons + stats.materials + stats.exams;
  const doneUnits = Math.min(stats.completed, stats.lessons) + opened + tried;
  const done = totalUnits ? percent(doneUnits, totalUnits) : 0;
  const inProgress = Math.max(0, Math.min(opened + tried, totalUnits) - doneUnits);
  const notStarted = Math.max(0, totalUnits - doneUnits - inProgress);

  const explained = await q<{ slug: string; name_ar: string }>(
    `select s.slug, s.name_ar from commerce.subjects s
      join commerce.settings st on st.key = 'explain.' || s.id::text
     where jsonb_array_length(coalesce(st.value->'ideas', '[]'::jsonb)) > 0
     order by s.sort_order asc limit 1`,
  ).catch(() => []);
  const explainTarget = explained[0] ? `/subjects/${explained[0].slug}/explain` : '/subjects';

  const quick = [
    { href: '/videos', label: 'المحاضرات', count: stats.lessons, unit: 'محاضرة', obj: 'play_button' },
    { href: explainTarget, label: 'الشرح', count: explained.length, unit: 'مادة', obj: 'open_book' },
    { href: '/library', label: 'الملخصات', count: stats.materials, unit: 'ملف', obj: 'memo' },
    { href: '/exams', label: 'الاختبارات', count: stats.exams, unit: 'اختبار', obj: 'clipboard' },
    { href: '/subjects', label: 'المواد', count: stats.subjects, unit: 'مادة', obj: 'books' },
  ];

  /* the one action the page offers: whatever the student was doing last */
  const step = cont
    ? { href: `/videos/${cont.lesson_id}`, title: cont.title, meta: cont.subject_name, cta: 'استكمال' }
    : opened < stats.materials
      ? { href: '/library', title: 'كمّل ملخص', meta: `فاتح ${ar(opened)} من ${ar(stats.materials)} ملخص — الباقي مستنيك.`, cta: 'افتح الملخصات' }
      : tried < stats.exams
        ? { href: '/exams', title: 'جرّب ١٠ أسئلة', meta: `عندك ${ar(stats.exams)} اختبار جاهز، ابدأ بأول محاولة.`, cta: 'ابدأ اختبار' }
        : { href: '/library', title: 'راجع آخر ملخص', meta: 'كل حاجة اتفتحت — راجع اللي ذاكرته.', cta: 'راجع' };

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden"
        style={{ padding: 'var(--row-gap) var(--page-margin) calc(var(--nav-h) + var(--sp-4))' }}>

        <div className="ref-rise flex items-center" style={{ height: 'var(--avatar)', gap: 'var(--sp-3)' }}>
          <span className="grid shrink-0 place-items-center rounded-full" aria-label={BRAND.name}
            style={{ width: 'var(--avatar)', height: 'var(--avatar)', background: '#232326', color: 'hsl(var(--accent))' }}>
            <Mark size={26} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="type-micro truncate" style={{ color: 'var(--top-grey)' }}>
              {stats.lessons === 0 ? 'مفيش محاضرات لسه' : `${ar(stats.lessons)} محاضرة متاحة`}
            </p>
            <p className="type-title mt-0.5 truncate" style={{ color: '#FFFFFF' }}>أهلاً، {firstName}</p>
          </div>
          <div className="flex shrink-0 items-center" style={{ gap: 'var(--gap-actions)' }}>
            <Link href="/settings" aria-label="مساعدة" className="grid place-items-center rounded-full"
              style={{ width: 'var(--q)', height: 'var(--q)', background: '#D8D8D8', color: '#161616' }}>
              <CircleHelp size={13} strokeWidth={2.8} />
            </Link>
            <Link href="/notifications" aria-label={unread > 0 ? `الإشعارات، ${unread} جديد` : 'الإشعارات'}
              className="relative grid place-items-center" style={{ width: 'var(--bell)', height: 'var(--bell)', color: '#FFFFFF' }}>
              <Bell size={26} strokeWidth={2.1} />
              {unread > 0 && (
                <span className="absolute rounded-full" aria-hidden
                  style={{ width: 'var(--dot)', height: 'var(--dot)', background: 'hsl(var(--accent))', top: 0, right: 0 }} />
              )}
            </Link>
          </div>
        </div>

        <Link href="/search" className="ref-rise ref-rise-2 mt-[var(--sp-4)] flex items-center rounded-[var(--r-pill)]"
          style={{ height: 'var(--search-h)', background: '#000000', padding: '0 var(--sp-2) 0 var(--sp-5)' }}>
          <span className="type-body flex-1" style={{ color: 'var(--search-placeholder)' }}>دور على ملخص أو محاضرة أو اختبار</span>
          <span className="grid shrink-0 place-items-center rounded-full" aria-hidden
            style={{ width: 'var(--filter-disc)', height: 'var(--filter-disc)', background: '#1C1C1C', color: '#FFFFFF' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 18, height: 18 }}>
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
            </svg>
          </span>
        </Link>

        {awayDays >= 2 && (
          <Link href="/mistakes" className="ref-rise ref-rise-3 mt-[var(--sp-3)] flex items-center"
            style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)' }}>
            <div className="min-w-0 flex-1">
              <p className="type-body truncate" style={nameInk}>وحشتنا يا {firstName}</p>
              <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                بقالك {ar(awayDays)} يوم. ابدأ بخمس دقايق مراجعة على اللي غلطت فيه.
              </p>
            </div>
            <ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />
          </Link>
        )}

        <div className="ref-rise ref-rise-3 grid grid-cols-2" style={{ marginTop: 'var(--row-gap)', gap: 'var(--card-gap)' }}>
          <StatCard label="المواد" figure={String(stats.subjects)} icon="/icons/books.webp" accent href="/subjects" />
          <StatCard label="الاختبارات" figure={String(stats.exams)} icon="/icons/clipboard.webp" href="/exams" />
        </div>
        <div className="ref-rise ref-rise-4 grid grid-cols-2" style={{ marginTop: 'var(--card-gap)', gap: 'var(--card-gap)' }}>
          <StatCard label="المحاضرات" figure={String(stats.lessons)} icon="/icons/play_button.webp" href="/videos" />
          <StatCard label="الملخصات" figure={String(stats.materials)} icon="/icons/memo.webp" href="/library" />
        </div>

        {/* the step: one card, one action */}
        <section className="ref-rise ref-rise-5" style={{ marginTop: 'var(--section-gap)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الخطوة التالية</h2>
          <Link href={step.href} className="sanad-card sanad-card-blue mt-[var(--sp-3)] flex flex-col justify-between"
            style={{ padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)', minHeight: 'calc(var(--card-h) * 0.86)' }}>
            <div className="flex items-start justify-between">
              <span className="type-micro" style={{ color: 'rgba(255,255,255,.72)', letterSpacing: '0.06em' }}>الخطوة التالية</span>
              <span className="grid place-items-center rounded-full"
                style={{ width: 'var(--disc)', height: 'var(--disc)', background: 'var(--disc-blue)' }}>
                <Arrow ink="var(--disc-blue-ink)" />
              </span>
            </div>
            <div>
              <p className="type-title" style={{ color: '#FFFFFF' }}>{step.title}</p>
              <p className="type-caption mt-1.5" style={{ color: 'rgba(255,255,255,.78)' }}>{step.meta}</p>
              <p className="type-caption mt-3 inline-flex items-center rounded-[var(--r-pill)]"
                style={{ padding: 'var(--sp-2) var(--sp-4)', background: 'rgba(0,0,0,.28)', color: '#FFFFFF', fontWeight: 700 }}>
                {step.cta}
              </p>
            </div>
          </Link>
        </section>

        {/* the progress strip: the three states, from the same counts */}
        <section className="ref-rise ref-rise-6" style={{ marginTop: 'var(--section-gap)' }}>
          <div className="flex items-baseline justify-between">
            <h2 className="type-heading" style={{ color: '#FFFFFF' }}>نظرة عامة</h2>
            <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>
              <span className="sanad-fig" style={{ color: '#FFFFFF' }}>{done}</span>٪ خلصت
            </span>
          </div>
          <div className="mt-[var(--sp-3)]" style={{ height: 'var(--status-h)', background: 'var(--raised-fill)', borderRadius: 'var(--r-tile)' }}>
            <div className="flex h-full items-center">
              {[
                { label: 'مكتمل', value: String(doneUnits), dot: '#3FD16B' },
                { label: 'قيد الدراسة', value: String(inProgress), dot: '#F5B32A' },
                { label: 'لم يبدأ', value: String(notStarted), dot: '#F0484F' },
              ].map(({ label, value, dot }, i) => (
                <div key={label} className="flex flex-1 items-center">
                  {i > 0 && <span aria-hidden style={{ width: 'var(--hairline)', height: 'var(--sp-7)', background: 'rgba(255,255,255,.15)' }} />}
                  <div className="flex flex-1 flex-col items-center justify-center gap-1">
                    <span className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
                      <span className="rounded-full" aria-hidden style={{ width: 'var(--sp-2)', height: 'var(--sp-2)', background: dot }} />
                      <span className="type-caption" style={{ color: 'rgba(255,255,255,.72)' }}>{label}</span>
                    </span>
                    <span className="sanad-fig font-bold leading-none" style={{ color: '#FFFFFF', fontSize: 'var(--fs-figure-sm)' }}>{value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-[var(--sp-2)] overflow-hidden" style={{ height: 'var(--sp-1)', borderRadius: 'var(--r-pill)', background: 'rgba(255,255,255,.08)' }}>
            <div style={{ width: `${done}%`, height: '100%', background: 'hsl(var(--accent))' }} />
          </div>
        </section>

        {/* quick access: one list, not five identical cards */}
        <section style={{ marginTop: 'var(--section-gap-list)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الوصول السريع</h2>
          <div className="mt-[var(--sp-3)] overflow-hidden divide-y divide-[rgba(255,255,255,.07)]"
            style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
            {quick.map((item, i) => (
              <Link key={item.label} href={item.href} className="flex w-full items-center text-start"
                style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)', minHeight: 'var(--row-h-sm)' }}>
                <Obj name={item.obj} size="var(--row-obj)" />
                <span className="min-w-0 flex-1">
                  <span className="type-body block truncate" style={nameInk}>{item.label}</span>
                  <span className="type-micro mt-1 block" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    {item.count === 0 ? `مفيش ${item.unit} لسه` : `${ar(item.count)} ${item.unit}`}
                  </span>
                </span>
                <ChevronLeft size={20} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />
              </Link>
            ))}
          </div>
        </section>

        {feed.length > 0 && (
          <section style={{ marginTop: 'var(--section-gap-list)' }}>
            <h2 className="type-heading" style={{ color: '#FFFFFF' }}>من الإدارة</h2>
            <div className="mt-[var(--sp-3)] space-y-[var(--sp-2)]">
              {feed.map((a) => (
                <article key={a.id} style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', overflow: 'hidden' }}>
                  {(a.has_image || a.image_url) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.has_image ? `/api/announcements/${a.id}/image` : (a.image_url as string)} alt=""
                      style={{ width: '100%', height: 'var(--sheet-h)', maxHeight: 'calc(var(--sheet-h) * 0.42)', objectFit: 'cover', display: 'block' }} />
                  )}
                  <div style={{ padding: 'var(--card-pad)' }}>
                    <p className="type-body" style={nameInk}>{a.title}</p>
                    {a.body && <p className="type-caption mt-1.5" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.6 }}>{a.body}</p>}
                    <p className="type-micro mt-2" style={{ color: 'rgba(255,255,255,.38)' }}>{formatDate(a.publish_at)}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {cont && (
          <p className="type-micro mt-[var(--sp-5)] text-center" style={{ color: 'rgba(255,255,255,.32)' }}>
            آخر حاجة وقفت عندها: {cont.title}
          </p>
        )}

        <SanadNav active="الرئيسية" />
      </main>
    </div>
  );
}
