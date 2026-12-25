'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ComponentType } from 'react';
import { cn } from '../lib/utils';

export type NavCapsuleItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  /** Only active on the exact path (used by the admin overview route). */
  exact?: boolean;
};

/**
 * The floating navigation capsule. The student shell and the admin area both
 * render this same component so the two never drift apart.
 */
export function NavCapsule({
  items,
  trailing,
  dense = false,
  className,
}: {
  items: NavCapsuleItem[];
  trailing?: React.ReactNode;
  /** Tightens the items when there are more than five of them. */
  dense?: boolean;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const active = (item: NavCapsuleItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <>
      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(11.5rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-obsidian via-obsidian/95 to-transparent',
          className,
        )}
        aria-hidden="true"
      />
      <nav className={cn('fixed inset-x-4 bottom-[env(safe-area-inset-bottom)] z-40', className)}>
        <div
          className={cn(
            'glass-strong kx-glass kx-glass-strong mx-auto flex items-center justify-between gap-0.5 rounded-full px-2 py-2 shadow-[0_18px_36px_-22px_rgba(0,0,0,0.95),0_10px_26px_-20px_rgba(109,95,187,0.35)]',
            dense ? 'max-w-[22rem]' : 'max-w-[19rem]',
          )}
        >
          {items.map((item) => {
            const on = active(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                onPointerDown={() => router.prefetch(item.href)}
                onMouseEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'nav-morph relative flex h-11 items-center justify-center rounded-full',
                  on ? (dense ? 'kx-icon kx-icon-strong gap-1.5 px-3' : 'kx-icon kx-icon-strong gap-2 px-4') : dense ? 'kx-icon w-8' : 'kx-icon w-11',
                )}
              >
                <Icon
                  className={cn(
                    'transition-colors',
                    dense ? 'h-[17px] w-[17px]' : 'h-[18px] w-[18px]',
                    on ? 'kx-ink' : 'text-ivory/55',
                  )}
                />
                {on ? <span className="kx-ink whitespace-nowrap text-[11px] font-bold">{item.label}</span> : null}
              </Link>
            );
          })}
          {trailing}
        </div>
      </nav>
    </>
  );
}
