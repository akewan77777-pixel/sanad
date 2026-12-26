import { BRAND } from '@/lib/brand';
import { Bell, CircleHelp } from 'lucide-react';
import { Mark } from '@/components/seal';
import { getSessionUser } from '@/lib/session';
import { displayName } from '@/lib/format';

/* identity at the leading edge, two lines, then the two actions at the far edge.
   The grey line is data, never copy: every screen passes its own. */
export async function SanadHeader({ line, loading, error }: { line: string; loading?: boolean; error?: boolean }) {
  // This strip is on every student screen: it has to say their name, not a
  // name written into the component.
  const me = await getSessionUser().catch(() => null);
  const who = displayName(me?.full_name ?? '');
  return (
    <div className="flex items-center" style={{ height: 'var(--avatar)', gap: 'var(--sp-3)' }}>
      <span
        className="grid shrink-0 place-items-center rounded-full"
        style={{ width: 'var(--avatar)', height: 'var(--avatar)', background: '#232326', color: 'hsl(var(--accent))' }}
        aria-label={BRAND.name}
      >
        <Mark size={26} />
      </span>
      <div className="min-w-0 flex-1">
        {loading ? (
          <span className="skel" style={{ display: 'block', width: '58%', height: 'var(--fs-micro)' }} />
        ) : (
          <p className="type-micro truncate" style={{ color: 'var(--top-grey)' }}>
            {error ? 'مش عارف العدد دلوقتي' : line}
          </p>
        )}
        <p className="type-title mt-0.5 truncate" style={{ color: '#FFFFFF' }}>{who ? `أهلاً، ${who}` : 'أهلاً بك'}</p>
      </div>
      <div className="flex shrink-0 items-center" style={{ gap: 'var(--gap-actions)' }}>
        <button
          type="button"
          aria-label="مساعدة"
          className="grid place-items-center rounded-full"
          style={{ width: 'var(--q)', height: 'var(--q)', background: '#D8D8D8', color: '#161616' }}
        >
          <CircleHelp size={13} strokeWidth={2.8} />
        </button>
        <button
          type="button"
          aria-label="الإشعارات"
          className="relative grid place-items-center"
          style={{ width: 'var(--bell)', height: 'var(--bell)', color: '#FFFFFF' }}
        >
          <Bell size={26} strokeWidth={2.1} />
          <span
            className="absolute rounded-full"
            style={{ width: 'var(--dot)', height: 'var(--dot)', background: 'hsl(var(--accent))', top: 0, right: 0 }}
            aria-hidden
          />
        </button>
      </div>
    </div>
  );
}
