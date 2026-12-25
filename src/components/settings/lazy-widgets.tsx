'use client';

import dynamic from 'next/dynamic';

function Skeleton() {
  return <div aria-hidden className="h-28 w-full animate-pulse rounded-3xl bg-[var(--surface-2,rgba(255,255,255,0.05))]" />;
}

// These panels are heavy (WebAuthn, animation rigs, pickers) and are rarely the
// reason someone opens the settings page, so they load on demand instead of
// riding along in the page's first bundle.
export const LazyCharacterPicker = dynamic(
  () => import('../character-picker').then((m) => ({ default: m.CharacterPicker })),
  { ssr: false, loading: Skeleton },
);

export const LazyPasskeySettings = dynamic(
  () => import('../passkey-settings').then((m) => ({ default: m.PasskeySettings })),
  { ssr: false, loading: Skeleton },
);

export const LazyAssistantStyleSettings = dynamic(
  () => import('../assistant-style-settings').then((m) => ({ default: m.AssistantStyleSettings })),
  { ssr: false, loading: Skeleton },
);

export const LazySoundSettings = dynamic(
  () => import('../sound-settings').then((m) => ({ default: m.SoundSettings })),
  { ssr: false, loading: Skeleton },
);
