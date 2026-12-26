'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/* The group's error boundary. One file, and it covers every promoted route under
   (sanad) - a route that throws degrades to this, and the rest of the app keeps
   serving. It offers the two things that actually help: try again, or go home. */
export default function SanadError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // the server logs the digest; the student only needs a plain sentence
    console.error('[sanad] route error', error.digest ?? error.message);
  }, [error]);

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center"
        style={{ padding: 'var(--row-gap) var(--page-margin)' }}>
        <div className="sanad-card sanad-card-dark" style={{ padding: 'var(--sp-5)' }}>
          <span className="grid place-items-center rounded-full"
            style={{ width: 'var(--disc)', height: 'var(--disc)', background: 'var(--disc-dark)', color: '#FFFFFF' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
              style={{ width: 24, height: 24 }}>
              <path d="M12 8v5" /><path d="M12 17h.01" /><circle cx="12" cy="12" r="9" />
            </svg>
          </span>
          <p className="type-title mt-[var(--sp-4)]" style={{ color: '#FFFFFF' }}>حصلت مشكلة في الصفحة دي</p>
          <p className="type-caption mt-[var(--sp-2)]" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.7 }}>
            الباقي شغال عادي. جرّب تفتحها تاني، ولو المشكلة فضلت كلّم الإدارة.
          </p>
          <div className="mt-[var(--sp-5)] flex items-center" style={{ gap: 'var(--sp-2)' }}>
            <button type="button" onClick={reset}
              className="type-title flex flex-1 items-center justify-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--btn-h)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
              جرّب تاني
            </button>
            <Link href="/home"
              className="type-caption flex items-center justify-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--btn-h)', paddingInline: 'var(--sp-5)', border: '1px solid rgba(255,255,255,.16)', color: '#FFFFFF' }}>
              الرئيسية
            </Link>
          </div>
          {error.digest && (
            <p className="type-micro mt-[var(--sp-4)]" style={{ color: 'rgba(255,255,255,.3)' }}>
              كود المشكلة: <span className="sanad-fig">{error.digest}</span>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
