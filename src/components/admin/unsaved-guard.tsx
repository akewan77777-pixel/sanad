'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * One guard for every admin form: it watches the forms that actually have a
 * save button, and while one of them has unsaved edits it shows a small pill
 * and asks the browser to confirm before leaving the page. Filter boxes and
 * GET forms are ignored so it never cries wolf.
 */
export function AdminUnsavedGuard() {
  const [dirty, setDirty] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setDirty(false);
  }, [pathname]);

  useEffect(() => {
    const isTracked = (form: HTMLFormElement | null) => {
      if (!form) return false;
      if ((form.getAttribute('method') ?? 'post').toLowerCase() === 'get') return false;
      return Boolean(form.querySelector('button[type=submit], input[type=submit]'));
    };

    const onEdit = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const form = target?.closest?.('form') as HTMLFormElement | null;
      if (!isTracked(form)) return;
      setDirty(true);
    };
    const onSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement | null;
      if (!isTracked(form)) return;
      setDirty(false);
    };

    document.addEventListener('input', onEdit, true);
    document.addEventListener('change', onEdit, true);
    document.addEventListener('submit', onSubmit, true);
    return () => {
      document.removeEventListener('input', onEdit, true);
      document.removeEventListener('change', onEdit, true);
      document.removeEventListener('submit', onSubmit, true);
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!dirty) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-40 flex justify-center px-4">
      <p className="pointer-events-auto rounded-full border border-amber-400/30 bg-[#1b1708]/90 px-3.5 py-1.5 text-[11px] font-semibold text-amber-200 shadow-lg backdrop-blur">
        فيه تغييرات مش محفوظة — اضغط حفظ قبل ما تسيب الصفحة
      </p>
    </div>
  );
}
