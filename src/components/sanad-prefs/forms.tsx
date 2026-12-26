'use client';

import { useActionState, useState } from 'react';
import { saveIdentity, changePassword, setTheme, signOut, type Act } from '@/app/prefs/actions';
import { ar } from '@/lib/manage/ar';

function Line({ state }: { state: Act | null }) {
  if (!state) return null;
  return (
    <p className="sx-meta mt-2" style={{ textAlign: 'center', color: state.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>
      {state.message}
    </p>
  );
}

/** الاسم والصورة — the name the greeting says, and the picture beside it. */
export function IdentityForm({ name, hasPhoto, photoUrl }: { name: string; hasPhoto: boolean; photoUrl: string }) {
  const [state, action, busy] = useActionState<Act | null, FormData>(saveIdentity, null);
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <form action={action} className="sx-panel" style={{ padding: 16 }}>
      <div className="sx-row" style={{ paddingTop: 0 }}>
        <span className="sx-avatar" aria-hidden>
          {hasPhoto || picked ? <img src={photoUrl} alt="" /> : <span>{name.slice(0, 1)}</span>}
        </span>
        <div className="grow">
          <p className="sx-name">الاسم والصورة</p>
          <p className="sx-meta">{picked ?? (hasPhoto ? 'فيه صورة' : 'مفيش صورة')}</p>
        </div>
      </div>
      <label className="sx-meta" htmlFor="p-name">الاسم</label>
      <div className="sx-field">
        <input id="p-name" name="name" className="sx-input" defaultValue={name} required minLength={2} maxLength={60} />
      </div>
      <label className="sx-drop mt-3" htmlFor="p-photo">
        <input
          id="p-photo"
          name="photo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setPicked(e.target.files?.[0]?.name ?? null)}
        />
        <span className="sx-drop-name">{picked ? 'صورة تانية' : 'غيّر الصورة'}</span>
        <span className="sx-meta">PNG أو JPG — ٢ ميجا كحد أقصى</span>
      </label>
      <button className="sx-btn block mt-3" type="submit" disabled={busy}>{busy ? 'بيحفظ…' : 'احفظ'}</button>
      <Line state={state} />
    </form>
  );
}

/** كلمة المرور — current, new, and a repeat. */
export function PasswordForm() {
  const [state, action, busy] = useActionState<Act | null, FormData>(changePassword, null);
  return (
    <form action={action} className="sx-panel" style={{ padding: 16 }}>
      <p className="sx-name">كلمة المرور</p>
      <p className="sx-meta">تغييرها بيقفل أي جهاز تاني</p>
      <div className="sx-field mt-3">
        <input name="current" type="password" className="sx-input" placeholder="كلمة المرور الحالية" required autoComplete="current-password" />
      </div>
      <div className="sx-field mt-2">
        <input name="next" type="password" className="sx-input" placeholder="الجديدة" required autoComplete="new-password" />
      </div>
      <div className="sx-field mt-2">
        <input name="again" type="password" className="sx-input" placeholder="الجديدة تاني" required autoComplete="new-password" />
      </div>
      <button className="sx-btn block mt-3" type="submit" disabled={busy}>{busy ? 'بيغير…' : 'غيّر كلمة المرور'}</button>
      <Line state={state} />
    </form>
  );
}

/** الوضع الليلي — the switch is a submit button, and the page turns at once. */
export function ThemeForm({ theme }: { theme: 'dark' | 'light' }) {
  const [state, action, busy] = useActionState<Act | null, FormData>(setTheme, null);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <form
      action={action}
      onSubmit={() => {
        // paint immediately, then let the server store it
        const r = document.documentElement;
        r.classList.remove('light', 'dark');
        r.classList.add(next);
        r.style.colorScheme = next;
        try { localStorage.setItem('ledgr:theme', next); } catch {}
      }}
    >
      <input type="hidden" name="theme" value={next} />
      <div className="sx-row" style={{ paddingTop: 0 }}>
        <div className="grow">
          <p className="sx-name">الوضع الليلي</p>
          <p className="sx-meta">{theme === 'dark' ? 'غامق دلوقتي' : 'فاتح دلوقتي'}</p>
        </div>
        <button type="submit" className="sx-switch" data-on={theme === 'dark' ? '1' : '0'} role="switch" aria-checked={theme === 'dark'} aria-label="الوضع الليلي" disabled={busy}>
          <i />
        </button>
      </div>
      <Line state={state} />
    </form>
  );
}

/** تسجيل خروج — one form, one button, the session dies. */
export function SignOutForm() {
  return (
    <form action={signOut}>
      <div className="sx-row" style={{ paddingTop: 0 }}>
        <div className="grow">
          <p className="sx-name" style={{ color: 'var(--sx-danger)' }}>تسجيل خروج</p>
          <p className="sx-meta">يخرج من الجهاز ده بس</p>
        </div>
        <button type="submit" className="sx-btn quiet">اخرج</button>
      </div>
    </form>
  );
}
