'use client';

import { useMemo, useState, useTransition } from 'react';
import { cn } from '../../../lib/utils';
import { purgeTestDataAction, type TestAccount } from '../../../app/admin/settings/actions';

const WORD = 'امسح';

/** Each test account gets its own call: keep it, or mark it for removal. */
export function DangerZone({ accounts }: { accounts: TestAccount[] }) {
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [word, setWord] = useState('');
  const [sure, setSure] = useState(false);
  const [busy, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const chosen = useMemo(() => accounts.filter((a) => marked[a.id]), [accounts, marked]);
  const totals = useMemo(
    () => ({
      accounts: chosen.length,
      attempts: chosen.reduce((n, a) => n + a.attempts, 0),
      answers: chosen.reduce((n, a) => n + a.answers, 0),
    }),
    [chosen],
  );
  const armed = word.trim() === WORD && sure && chosen.length > 0;

  function mark(id: string, remove: boolean) {
    setMarked((prev) => ({ ...prev, [id]: remove }));
    setResult(null);
  }

  function fire() {
    const body = new FormData();
    body.set('confirm', word.trim());
    body.set('ids', JSON.stringify(chosen.map((a) => a.id)));
    if (sure) body.set('sure', 'on');
    start(async () => {
      const res = await purgeTestDataAction(body);
      if (res.ok) {
        setResult({ ok: true, text: `اتمسح ${res.removed} حساب و${res.attempts} محاولة و${res.answers} إجابة. الحسابات اللي سيبتها زي ما هي.` });
        setMarked({});
        setWord('');
        setSure(false);
      } else {
        setResult({ ok: false, text: res.message ?? 'مفيش حاجة اتمسحت.' });
      }
    });
  }

  return (
    <div className="rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-3.5">
      <p className="text-[12.5px] font-semibold text-red-200">بيانات الاختبار</p>
      <p className="mt-1 text-[11px] leading-5 text-ivory/50">
        كل حساب متعلّم «تجريبي» هنا، وانت تختار: «امسح» أو «سيب». اللي تسيبه مش هيتلمس. حسابك كأدمن مش موجود في القائمة أصلاً.
      </p>

      <ul className="mt-3 space-y-2">
        {accounts.length === 0 ? (
          <li className="rounded-xl bg-obsidian/30 px-3 py-2.5 text-[11.5px] text-ivory/45">مفيش حسابات تجريبية دلوقتي.</li>
        ) : (
          accounts.map((a) => {
            const remove = Boolean(marked[a.id]);
            return (
              <li key={a.id} className="rounded-xl border border-ivory/10 bg-obsidian/25 px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-ivory">{a.name}</p>
                    <p className="num mt-0.5 text-[10.5px] text-ivory/45">
                      {a.phone} · {a.attempts} محاولة · {a.answers} إجابة · من {a.created_at}
                    </p>
                  </div>
                  <div className="flex shrink-0 overflow-hidden rounded-full border border-ivory/12">
                    <button
                      type="button"
                      onClick={() => mark(a.id, true)}
                      aria-pressed={remove}
                      className={cn('px-3 py-1.5 text-[10.5px] transition-colors', remove ? 'bg-red-500/80 text-white' : 'text-ivory/50 hover:text-ivory/80')}
                    >
                      امسح
                    </button>
                    <button
                      type="button"
                      onClick={() => mark(a.id, false)}
                      aria-pressed={!remove}
                      className={cn('px-3 py-1.5 text-[10.5px] transition-colors', !remove ? 'bg-lime/20 text-lime-ink' : 'text-ivory/50 hover:text-ivory/80')}
                    >
                      سيب
                    </button>
                  </div>
                </div>
              </li>
            );
          })
        )}
      </ul>

      <div className="mt-3 rounded-xl bg-obsidian/30 px-3 py-2 text-[11.5px] leading-6 text-ivory/60">
        {totals.accounts > 0 ? (
          <p>
            هيتشال: <span className="num text-ivory">{totals.accounts}</span> حساب ·{' '}
            <span className="num text-ivory">{totals.attempts}</span> محاولة · <span className="num text-ivory">{totals.answers}</span> إجابة
            {accounts.length - totals.accounts > 0 ? (
              <span className="text-ivory/40"> · و{accounts.length - totals.accounts} حساب هيفضل زي ما هو</span>
            ) : null}
          </p>
        ) : (
          <p className="text-ivory/40">مفيش حساب متعلّم «امسح» — مفيش حاجة هتتشال.</p>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
        <input
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder={`اكتب «${WORD}»`}
          className="h-10 min-w-0 rounded-2xl bg-tint/[0.06] px-4 text-[12px] text-ivory placeholder:text-ivory/30 focus:bg-tint/[0.09] focus:outline-none"
        />
        <button
          type="button"
          onClick={fire}
          disabled={!armed || busy}
          className={cn(
            'inline-flex h-10 items-center justify-center rounded-full px-4 text-[11.5px] font-bold transition-colors',
            armed ? 'bg-red-500/80 text-white' : 'bg-red-500/15 text-red-200/50',
          )}
        >
          {busy ? 'بنمسح…' : 'امسح اللي علّمته'}
        </button>
      </div>
      <label className="mt-2 flex items-center gap-2 text-[11px] text-ivory/55">
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="accent-[#e5484d]" />
        فاهم إن ده مفيش رجوع فيه
      </label>

      {result ? <p className={cn('mt-2 text-[11.5px]', result.ok ? 'text-lime-ink' : 'text-red-300')}>{result.text}</p> : null}
    </div>
  );
}
