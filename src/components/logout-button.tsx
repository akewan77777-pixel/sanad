'use client';

import { useState } from 'react';
import { LogOut } from './icons/LogOut';
import { cn } from '../lib/utils';

export function LogoutButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    // the pages this device kept for offline use belong to the session that just ended
    navigator.serviceWorker?.controller?.postMessage({ type: 'clear-pages' });
    window.location.href = '/';
  }
  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className={cn(
        'inline-flex items-center gap-2 rounded-2xl px-2.5 py-2 text-[12.5px] text-ivory/60 transition-colors hover:text-ivory dark:text-ivory/55 dark:hover:text-ivory',
        className,
      )}
    >
      <LogOut className="h-4 w-4" strokeWidth={1.6} />
      {compact ? null : <span>{busy ? 'خروج...' : 'تسجيل الخروج'}</span>}
    </button>
  );
}
