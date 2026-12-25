'use client';

import { useEffect, useState } from 'react';
import { BellRinging } from './icons/BellRinging';

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

type State = 'unsupported' | 'default' | 'denied' | 'on' | 'busy';

type TestReport = {
  configured?: boolean;
  registered?: number;
  sent?: number;
  dropped?: number;
  failed?: number;
  reasons?: string[];
};

/** Every failure the server can report, in words the student can act on. */
function explain(report: TestReport): string {
  const reasons = report.reasons ?? [];
  if (report.configured === false || reasons.includes('vapid_missing')) return 'الإشعارات مش متظبطة على السيرفر (مفاتيح VAPID ناقصة).';
  if (reasons.includes('no_device') || report.registered === 0) return 'الجهاز ده مش مسجل على السيرفر — اقفل المفتاح وافتحه تاني.';
  if (reasons.includes('expired')) return 'اشتراك الجهاز انتهى عند المتصفح. اقفل المفتاح وافتحه تاني عشان يتجدد.';
  const fail = reasons.find((r) => r.startsWith('send_'));
  if (fail) return 'السيرفر بعت بس المتصفح رفض (' + fail.replace('send_', '') + '). اقفل المفتاح وافتحه تاني.';
  if (reasons.includes('db_error')) return 'مشكلة مؤقتة في قاعدة البيانات، جرّب تاني.';
  if ((report.sent ?? 0) > 0) return 'اتبعت. لو مش ظاهر، اتأكد إن الجهاز مش في وضع صامت.';
  return 'الجهاز ده مش مسجل للإشعارات لسه. اقفل المفتاح وافتحه تاني، ووافق على إذن الإشعارات لما المتصفح يسألك.';
}

/**
 * Turns on real system notifications for the installed app: the same event that
 * writes a line in the bell is pushed to this device through the service worker.
 */
export function PushToggle({ variant = 'button' }: { variant?: 'button' | 'switch' } = {}) {
  const [state, setState] = useState<State>('default');
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setState('unsupported');
      return;
    }
    if (Notification.permission === 'denied') {
      setState('denied');
      return;
    }
    if (Notification.permission === 'granted') {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then(async (sub) => {
          if (!sub) {
            setState('default');
            return;
          }
          // The browser kept its subscription; make sure the server still has it.
          const saved = await fetch('/api/push/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: sub.toJSON() }),
          }).catch(() => null);
          setState(saved?.ok ? 'on' : 'default');
        })
        .catch(() => setState('default'));
    }
  }, []);

  async function enable() {
    setState('busy');
    setNote(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'denied' : 'default');
        setNote('من غير إذن الإشعارات مش هيوصل.');
        return;
      }
      const keyRes = await fetch('/api/push/key');
      const { key } = (await keyRes.json()) as { key?: string };
      if (!key) {
        setState('default');
        setNote('الإشعارات لسه متظبطة على السيرفر.');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        }));
      const saved = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      if (!saved.ok) {
        setState('default');
        setNote('مقدرتش أسجل الجهاز، جرب تاني.');
        return;
      }
      setState('on');
      setNote('الإشعارات اتفعّلت على الجهاز ده.');
    } catch {
      setState('default');
      setNote('المتصفح رفض تفعيل الإشعارات.');
    }
  }

  async function disable() {
    setState('busy');
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch(`/api/push/subscribe?endpoint=${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE' }).catch(() => null);
        await sub.unsubscribe().catch(() => null);
      }
      setState('default');
      setNote('الإشعارات اتقفلت على الجهاز ده.');
    } catch {
      setState('on');
    }
  }

  async function test() {
    setNote('بيبعت إشعار تجربة…');
    try {
      if (Notification.permission !== 'granted') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          setState(permission === 'denied' ? 'denied' : 'default');
          setNote(permission === 'denied' ? 'الإشعارات مرفوضة من إعدادات المتصفح لهذا الموقع.' : 'من غير إذن الإشعارات مش هيوصل.');
          return;
        }
      }
      // Make sure this exact device is subscribed before asking the server to send.
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const keyRes = await fetch('/api/push/key').catch(() => null);
        const key = keyRes?.ok ? ((await keyRes.json()) as { key?: string }).key : null;
        if (!key) {
          setNote('الإشعارات مش متظبطة على السيرفر (مفتاح VAPID ناقص).');
          return;
        }
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) });
      }
      const saved = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      }).catch(() => null);
      if (!saved?.ok) {
        setNote(saved ? 'مقدرتش أسجل الجهاز على السيرفر، جرّب تاني.' : 'الشبكة قطعت وأنا بسجل الجهاز.');
        return;
      }
      setState('on');
      const res = await fetch('/api/push/test', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as TestReport;
      setNote(explain(data));
    } catch (e) {
      setNote(e instanceof Error && e.name === 'NotAllowedError' ? 'المتصفح رفض الإشعارات.' : 'مقدرتش أبعت الإشعار.');
    }
  }

  if (variant === 'switch') {
    const on = state === 'on';
    return (
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ivory">شغّل الإشعارات</p>
            <p className="mt-1 text-[11px] leading-6 text-ivory/45">
              إشعار على شاشة الموبايل لما ينزل ملخص أو امتحان أو إعلان، حتى لو التطبيق مقفول.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="شغّل الإشعارات"
            onClick={() => (on ? void disable() : void enable())}
            disabled={state === 'busy' || state === 'unsupported'}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-lime' : 'bg-tint/20'} disabled:opacity-50`}
          >
            <span
              className="absolute top-1 h-5 w-5 rounded-full bg-ivory transition-all"
              style={{ insetInlineStart: on ? '0.25rem' : '1.75rem' }}
            />
          </button>
        </div>
        {note ? <p className="mt-2 text-[10.5px] text-ivory/45">{note}</p> : null}
        {state === 'unsupported' ? <p className="mt-2 text-[10.5px] text-ivory/40">المتصفح مش بيدعم الإشعارات. ثبّت التطبيق على الشاشة الرئيسية.</p> : null}
        {state === 'denied' ? <p className="mt-2 text-[10.5px] text-ivory/40">الإشعارات مرفوضة من إعدادات المتصفح لهذا الموقع.</p> : null}
        {on ? (
          <button type="button" onClick={() => void test()} className="mt-2 text-[11px] text-lime-ink hover:underline">
            جرّب إشعار
          </button>
        ) : null}
      </div>
    );
  }

  if (state === 'unsupported') {
    return (
      <p className="text-[11px] leading-6 text-ivory/40">
        المتصفح ده مش بيدعم إشعارات النظام. ثبّت التطبيق على الشاشة الرئيسية وهتشتغل.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {state === 'on' ? (
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald/40 bg-emerald/12 px-2.5 py-1 text-[11px] font-semibold text-emerald">
            <BellRinging className="h-3.5 w-3.5" strokeWidth={1.8} /> الإشعارات مفعّلة
          </span>
          <button type="button" onClick={() => void test()} className="text-[11.5px] text-lime-ink hover:underline">
            جرّب إشعار
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => void enable()}
          disabled={state === 'busy'}
          className="inline-flex h-9 items-center gap-2 rounded-full bg-lime px-3.5 text-[12px] font-semibold text-obsidian disabled:opacity-60"
        >
          <BellRinging className="h-4 w-4" strokeWidth={1.9} />
          {state === 'busy' ? 'بيتفعّل…' : 'فعّل الإشعارات على الموبايل'}
        </button>
      )}
      {state === 'denied' ? (
        <span className="text-[10.5px] text-ivory/40">الإشعارات مرفوضة من إعدادات المتصفح لهذا الموقع.</span>
      ) : null}
      {note ? <span className="text-[10.5px] text-ivory/45">{note}</span> : null}
    </div>
  );
}
