'use client';

import { useState, useTransition } from 'react';
import { startTelegramLink, stopTelegramLink } from '../app/(app)/settings/telegram-actions';

/**
 * Student side of the Kewax bot: one tap gives a link and a short code. The
 * chat binds to the account when the code reaches the bot, so no phone number
 * is ever typed.
 */
export function TelegramLinkCard({ linked, bot }: { linked: boolean; bot: string }) {
  const [state, setState] = useState<{ code: string; url: string } | null>(null);
  const [isLinked, setLinked] = useState(linked);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();

  function link() {
    setError('');
    start(async () => {
      try {
        const result = await startTelegramLink();
        setState({ code: result.code, url: result.url });
      } catch {
        setError('مقدرناش نجهّز الكود. جرّب تاني.');
      }
    });
  }

  function unlink() {
    start(async () => {
      await stopTelegramLink();
      setLinked(false);
      setState(null);
    });
  }

  return (
    <div className="space-y-2.5">
      <p className="text-[12px] leading-6 text-ivory/55">
        {isLinked
          ? 'حسابك مربوط ببوت Kewax. هيوصلك عليه: أي مادة جديدة، نتيجتك، وتنبيه قبل الامتحان بيوم.'
          : 'اربط حسابك ببوت Kewax على تليجرام، وهيوصلك عليه أي مادة جديدة ونتيجتك والتنبيهات — من غير ما تكتب رقمك.'}
      </p>

      {state ? (
        <div className="rounded-2xl bg-tint/[0.06] p-3">
          <p className="text-[11.5px] text-ivory/60">افتح البوت وابعتله الكود ده:</p>
          <p className="num mt-1 text-[20px] font-black tracking-[0.2em] text-ivory">{state.code}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a
              href={state.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-[linear-gradient(145deg,#244BFF,#7656DB)] px-4 py-2 text-[11.5px] font-bold text-white"
            >
              افتح Kewax على تليجرام
            </a>
            <span className="text-[10.5px] text-ivory/40">الكود صالح ساعة، ومرة واحدة بس.</span>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={link}
          disabled={busy}
          className="rounded-full bg-tint/[0.1] px-4 py-2 text-[11.5px] font-semibold text-ivory disabled:opacity-50"
        >
          {busy ? 'بنجهّز...' : isLinked ? 'كود ربط جديد' : 'اربط حسابي'}
        </button>
        {isLinked ? (
          <button type="button" onClick={unlink} disabled={busy} className="text-[11px] text-ivory/45">
            افصل الربط
          </button>
        ) : (
          <span className="num text-[10.5px] text-ivory/35">@{bot}</span>
        )}
      </div>
      {error ? <p className="text-[11px] text-rose-300">{error}</p> : null}
    </div>
  );
}
