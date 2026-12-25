import Link from 'next/link';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { ClipboardCheck } from '../../../components/icons/ClipboardCheck';
import { FileText } from '../../../components/icons/FileText';
import { BookOpen } from '../../../components/icons/BookOpen';
import { LayoutGrid } from '../../../components/icons/LayoutGrid';
import { PlayCircle } from '../../../components/icons/PlayCircle';
import { requireUser } from '../../../lib/session';
import { announcementsFeed, continueWatching, studentOverview } from '../../../lib/queries';
import { displayName, formatDate, greeting, percent } from '../../../lib/format';
import { Progress } from '../../../components/ui';
import { CountUp, RevealText } from '../../../components/reveal';
import { Magnetic } from '../../../components/magnetic';
import { AcademicProgress } from '../../../components/academic-progress';
import { ScrollReveal } from '../../../components/scroll-reveal';
import { SandCanvas } from '../../../components/sand-canvas';
import { LocalGreeting } from '../../../components/local-greeting';
import { RotatingText } from '../../../components/text/rotating-text';
import { Search } from '../../../components/icons/Search';
import { Bell } from '../../../components/icons/Bell';
import { one, q } from '../../../lib/db';

export const dynamic = 'force-dynamic';

function Object({ value, label, accent }: { value: number; label: string; accent: 'sculpt' | 'charcoal' }) {
  const surface = accent === 'sculpt' ? 'sand-sculpt kx-glass kx-glass-strong' : 'sand kx-glass';
  const sub = accent === 'sculpt' ? 'kx-ink-soft' : 'kx-ink-soft opacity-80';
  return (
    <div className={`${surface} relative overflow-hidden rounded-[26px] px-4 py-5`}>
      <span className="num kx-ink relative z-10 block font-display text-[38px] font-black leading-none">
        <CountUp value={value} />
      </span>
      <span className={`relative z-10 mt-2 block text-[11.5px] ${sub}`}>{label}</span>
    </div>
  );
}


import Script from 'next/script';

export default async function HomePage({ searchParams }: { searchParams?: Promise<{ probe?: string }> }) {
  const probeRaw = (await searchParams)?.probe ?? '';
  const hide = new Set(probeRaw.split(',').filter(Boolean));
  const user = await requireUser();
  const [stats, cont, feed, bell, seen] = await Promise.all([
    studentOverview(user.id),
    continueWatching(user.id),
    announcementsFeed(user.id, 4),
    one<{ n: string }>(`select count(*)::text as n from commerce.notifications where user_id = $1 and read_at is null`, [user.id]).catch(() => null),
    // «عتاب الغياب»: بنسأل آخر مرة فتح التطبيق قبل كده، مش آخر مرة دلوقتي
    one<{ days: string | null }>(
      `select floor(extract(epoch from (now() - max(last_seen_at))) / 86400)::text as days
         from commerce.sessions where user_id = $1 and last_seen_at < now() - interval '10 minutes'`,
      [user.id],
    ).catch(() => null),
  ]);
  const awayDays = Number(seen?.days ?? 0);
  const unread = Number(bell?.n ?? 0);
  const firstName = displayName(user.full_name);
  // Progress counts every kind of work that exists: lectures finished, summaries
  // opened, and exams attempted. With no lectures published yet, a student who has
  // read four summaries is not at 0%.
  const opened = Math.min(stats.materialsOpened, stats.materials);
  const tried = Math.min(stats.attempts, stats.exams);
  const totalUnits = stats.lessons + stats.materials + stats.exams;
  const doneUnits = Math.min(stats.completed, stats.lessons) + opened + tried;
  const done = totalUnits ? percent(doneUnits, totalUnits) : 0;

  // «الشرح»: a subject that has an uploaded explanation gets its own door on the home screen
  const explained = await q<{ slug: string; name_ar: string }>(
    `select s.slug, s.name_ar from commerce.subjects s
      join commerce.settings st on st.key = 'explain.' || s.id::text
     where jsonb_array_length(coalesce(st.value->'ideas', '[]'::jsonb)) > 0
     order by s.sort_order asc limit 1`,
  ).catch(() => []);
  const explainTarget = explained[0] ? `/subjects/${explained[0].slug}/explain` : '/subjects';

  const quick = [
    { href: '/videos', label: 'المحاضرات', count: stats.lessons, unit: 'محاضرة', icon: PlayCircle },
    { href: explainTarget, label: 'الشرح', count: explained.length, unit: 'مادة', icon: BookOpen },
    { href: '/library', label: 'الملخصات', count: stats.materials, unit: 'ملف', icon: FileText },
    { href: '/exams', label: 'الاختبارات', count: stats.exams, unit: 'اختبار', icon: ClipboardCheck },
    { href: '/subjects', label: 'المواد', count: stats.subjects, unit: 'مادة', icon: LayoutGrid },
  ];

  return (
    <div className="mx-auto max-w-[1160px]">
      {awayDays >= 2 ? (
        <Link
          href="/mistakes"
          className="sand-flat mb-4 mt-3 flex items-center justify-between gap-3 rounded-[22px] px-4 py-3"
        >
          <span>
            <span className="block text-[12.5px] font-bold text-ivory">وحشتنا يا {firstName} 👋</span>
            <span className="mt-0.5 block text-[11.5px] text-ivory/55">
              بقالك {awayDays} يوم. ابدأ بخمس دقايق مراجعة على اللي غلطت فيه.
            </span>
          </span>
          <ArrowLeft className="h-4 w-4 shrink-0 text-ivory/40" strokeWidth={1.8} />
        </Link>
      ) : null}

      {/* ---------- hero ---------- */}
      <section className="animate-rise">
        {hide.has('p') ? null : <div id="kx-particle-word" style={{ width: "100%", height: "clamp(150px, 40vw, 215px)", position: "relative", zIndex: 3 }} />}
        <div className="mt-4 flex items-center gap-2">
          <Link
            href="/search"
            className="glass flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-4 text-[12.5px] text-ivory/45 transition-colors hover:text-ivory/70"
          >
            <Search className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span className="truncate">دور على ملخص أو محاضرة أو اختبار</span>
          </Link>
          <Link
            data-kx-slot="bell"
            href="/notifications"
            aria-label={unread > 0 ? `الإشعارات، ${unread} جديد` : 'الإشعارات'}
            className="glass relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-ivory/70 transition-colors hover:text-ivory"
          >
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.7} />
            {unread > 0 ? (
              <span className="num absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1 text-[10px] font-bold text-obsidian">
                {unread > 9 ? '٩+' : unread}
              </span>
            ) : null}
          </Link>
        </div>

        {/* primary surface: lime panel carries the main action */}
        <div className="sand-sculpt kx-glass kx-glass-strong relative mt-8 overflow-hidden rounded-[30px] p-5">
          {hide.has('s') ? null : <SandCanvas className="pointer-events-none absolute inset-0 h-full w-full opacity-90 mix-blend-soft-light" />}
          <svg aria-hidden viewBox="0 0 200 200" className="pointer-events-none absolute -left-10 -top-12 h-44 w-44 opacity-[0.10] blur-2xl">
            <defs>
              <linearGradient id="org1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#A99AF5" />
                <stop offset="1" stopColor="#E5A0C6" />
              </linearGradient>
            </defs>
            <path fill="url(#org1)" d="M104 8c26-4 44 12 52 34 8 22 6 44-10 62-16 18-40 26-62 20-22-6-36-24-40-46-4-22 4-42 22-56C76 12 88 10 104 8Z" />
          </svg>
          <div className="relative z-10">
            <p className="kx-ink-soft text-[11px] font-bold tracking-[0.16em]">الخطوة التالية</p>
            {cont ? (
              <>
                <p className="kx-ink mt-2 font-display text-[19px] font-black leading-[1.4]">{cont.title}</p>
                <p className="kx-ink-soft mt-1.5 text-[12px]">
                  {cont.subject_name}
                  {cont.completed_at ? ' · محاضرة مكتملة' : cont.position_seconds > 0 ? ` · وقفت عند ${Math.floor(cont.position_seconds / 60)}:${String(Math.floor(cont.position_seconds % 60)).padStart(2, '0')}` : ''}
                </p>
              </>
            ) : (
              <>
                <p className="kx-ink mt-2 font-display text-[19px] font-black leading-[1.4]">
                  {opened < stats.materials ? 'كمّل ملخص' : tried < stats.exams ? 'جرّب 10 أسئلة' : 'راجع آخر ملخص'}
                </p>
                <p className="kx-ink-soft mt-1.5 text-[12px]">
                  {opened < stats.materials
                    ? `فاتح ${opened} من ${stats.materials} ملخص — الباقي مستنيك.`
                    : tried < stats.exams
                      ? `عندك ${stats.exams} اختبار جاهز، ابدأ بأول محاولة.`
                      : 'كل حاجة اتفتحت — راجع اللي ذاكرته.'}
                </p>
              </>
            )}
            <Magnetic className="mt-4 inline-flex">
              <Link
                data-kx-slot="cta"
                href={cont ? `/videos/${cont.lesson_id}` : opened < stats.materials ? '/library' : tried < stats.exams ? '/exams' : '/library'}
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#08080D] px-6 text-[12.5px] font-bold text-ivory shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)] transition-transform duration-300 group-hover:scale-[1.02]"
              >
                {cont ? 'استكمال' : opened < stats.materials ? 'افتح الملخصات' : tried < stats.exams ? 'ابدأ اختبار' : 'راجع'} 
                <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" strokeWidth={2.2} />
              </Link>
            </Magnetic>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Object value={stats.subjects} label="مادة دراسية" accent="sculpt" />
          <Object value={stats.exams} label="اختبار متاح" accent="charcoal" />
        </div>
      </section>

      {/* ---------- progress ---------- */}
      <ScrollReveal className="mt-10">
        <AcademicProgress
          percent={done}
          completed={stats.completed}
          lessons={stats.lessons}
          opened={opened}
          materials={stats.materials}
          attempts={tried}
          exams={stats.exams}
        />
      </ScrollReveal>

      {/* ---------- quick access: dimensional panels ---------- */}
      <ScrollReveal className="mt-10" delay={0.05}>
        <h2 className="font-display text-[19px] font-black text-ivory">الوصول السريع</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {quick.map((q, i) => {
            const Icon = q.icon;
            const lime = i % 2 === 0;
            return (
              <Link
                key={q.href}
                href={q.href}
                className="sand-flat group relative overflow-hidden rounded-[26px] p-4 transition-transform duration-500 ease-signature hover:-translate-y-1"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${lime ? 'bg-[linear-gradient(145deg,#244BFF,#7656DB)] text-white' : 'bg-tint/10 text-lime-ink'}`}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                </span>
                <span className="mt-4 block font-display text-[15px] font-bold text-ivory">{q.label}</span>
                <span className="num mt-1 block text-[11px] text-ivory/55">
                  {q.count} {q.unit}
                </span>
                <span className="pointer-events-none absolute -left-6 -top-8 h-24 w-24 rounded-full bg-plum/20 blur-2xl opacity-60 transition-opacity duration-500 group-hover:opacity-100" />
              </Link>
            );
          })}
        </div>
      </ScrollReveal>

      {/* ---------- continue ---------- */}
      {cont ? (
        <section className="mt-10">
          <Link href={`/videos/${cont.lesson_id}`} className="sand relative block overflow-hidden rounded-[28px] p-5">
            <span className="pointer-events-none absolute -right-8 -bottom-10 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(118,86,219,0.5),transparent_70%)]" />
            <p className="text-[11px] tracking-[0.16em] text-ivory/60">استكمال</p>
            <p className="mt-2 font-display text-[17px] font-black leading-snug text-ivory">{cont.title}</p>
            <p className="mt-1 text-[11.5px] text-ivory/65">{cont.subject_name}</p>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(145deg,#244BFF,#7656DB)] text-ivory">
                <PlayCircle className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="text-[12px] text-ivory/80">استكمل من حيث توقفت</span>
            </div>
          </Link>
        </section>
      ) : null}

      {/* ---------- announcements ---------- */}
      {feed.length > 0 ? (
      <ScrollReveal className="mt-10" delay={0.05}>
        <h2 className="font-display text-[19px] font-black text-ivory">من الإدارة</h2>
        {(
          <ul className="mt-3 space-y-2.5">
            {feed.map((a) => (
              <li key={a.id} className="glass-soft overflow-hidden rounded-[22px]">
                {a.has_image || a.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={a.has_image ? `/api/announcements/${a.id}/image` : (a.image_url as string)}
                    alt=""
                    className="h-40 w-full object-cover"
                  />
                ) : null}
                <div className="px-4 py-3.5">
                  <p className="font-display text-[13.5px] font-bold text-ivory">{a.title}</p>
                  {a.body ? <p className="mt-1.5 line-clamp-2 text-[12px] leading-7 text-soft">{a.body}</p> : null}
                  <p className="mt-2 text-[10.5px] text-ivory/35">{formatDate(a.publish_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </ScrollReveal>
      ) : null}
    </div>
  );
}
