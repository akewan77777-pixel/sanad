import { BRAND } from '../lib/brand';
import { cn } from '../lib/utils';

const blobMask = {
  WebkitMaskImage: 'url(/ledgr-blob-mask.svg)',
  maskImage: 'url(/ledgr-blob-mask.svg)',
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
} as const;

const maskStyle = {
  ...blobMask,
  backgroundImage: 'radial-gradient(72% 62% at 26% 18%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 62%), linear-gradient(135deg, #6062CE 0%, #575BCE 18%, #4C4FC6 36%, #4A44AE 52%, #4F3DA1 70%, #5C4397 85%, #6E4C8A 100%)',
} as const;

/**
 * سند identity mark: four-lobe blob with two eyes.
 * Body is a CSS-masked gradient (SVG paint-server gradients render blank on pages
 * that use background-clip:text), eyes are plain CSS ellipses on top.
 */
/* The S itself is painted with the nav bar's violet family: no sheen, no glow. */
const MARK_GRADIENT =
  'linear-gradient(135deg, #6062CE 0%, #5256CC 26%, #4B46B2 48%, #4E3CA2 70%, #64468F 100%)';

const SMALL_GRADIENT =
  'radial-gradient(70% 62% at 26% 18%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 58%), linear-gradient(135deg, #6062CE 0%, #5256CC 26%, #4B46B2 48%, #4E3CA2 70%, #64468F 100%)';

/**
 * KEWEX has no mark of its own: every icon in the repo, back through v3, is this
 * same blob. Until he gives it one, a KEWEX build shows its name alone rather
 * than wearing سند's mark - the mark is what he recognises at a glance, so the
 * wrong one is worse than none.
 */
const HAS_OWN_MARK = BRAND.id !== 'kewex';

export function Mark({ size = 40, className, breathe = true }: { size?: number; className?: string; breathe?: boolean }) {
  if (!HAS_OWN_MARK) return null;
  const mask = {
    WebkitMaskImage: 'url(/icons/sanad-mask-v6.png)',
    maskImage: 'url(/icons/sanad-mask-v6.png)',
    WebkitMaskSize: '100% 100%',
    maskSize: '100% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  } as const;
  return (
    <span
      className={cn('relative inline-block shrink-0 transition-transform duration-200 active:scale-90', breathe && 'mark-breathe', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="block h-full w-full" style={{ ...mask, backgroundImage: MARK_GRADIENT }} />
    </span>
  );
}

export function Lockup({ size = 'md', className, bare = false }: { size?: 'sm' | 'md' | 'lg'; className?: string; bare?: boolean }) {
  const markSize = size === 'lg' ? 54 : size === 'md' ? 40 : 34;
  return (
    <span className={cn('relative inline-flex items-center gap-2.5', className)}>
      <Mark size={markSize} />
      <span className={cn('font-display font-black tracking-[-0.01em] text-ivory', size === 'lg' ? 'text-[22px]' : size === 'md' ? 'text-[17px]' : 'text-[15px]')}>
        {BRAND.name}
      </span>
      {bare ? null : <span className="sr-only">{BRAND.fullName}</span>}
    </span>
  );
}
