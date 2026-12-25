'use client';

import { useEffect, useState } from 'react';
import { Search } from '../icons/Search';

/**
 * Filters the settings cards by whatever the owner types. It works on the
 * rendered sections (each Card carries data-settings-card), so adding a new
 * setting needs no change here.
 */
export function SettingsSearch() {
  const [term, setTerm] = useState('');
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    const needle = term.trim().toLowerCase();
    const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-settings-card]'));
    let shown = 0;
    for (const card of cards) {
      const hay = `${card.dataset.settingsTitle ?? ''} ${card.textContent ?? ''}`.toLowerCase();
      const hit = !needle || hay.includes(needle);
      card.style.display = hit ? '' : 'none';
      if (hit) shown += 1;
    }
    // a section heading with nothing under it is noise while searching
    const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-settings-group]'));
    for (const group of groups) {
      let anyVisible = false;
      let node = group.nextElementSibling as HTMLElement | null;
      while (node && !node.hasAttribute('data-settings-group')) {
        if (node.hasAttribute('data-settings-card') && node.style.display !== 'none') anyVisible = true;
        node = node.nextElementSibling as HTMLElement | null;
      }
      group.style.display = anyVisible ? '' : 'none';
    }
    setEmpty(needle.length > 0 && shown === 0);
  }, [term]);

  return (
    <div className="mb-4">
      <label className="flex items-center gap-2 rounded-2xl bg-tint/[0.06] px-3.5 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-ivory/40" />
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="دوّر في الإعدادات — اكتب «نسخة» أو «إشعار» أو «صلاحيات»"
          className="h-6 w-full bg-transparent text-[12.5px] text-ivory placeholder:text-ivory/30 focus:outline-none"
        />
        {term ? (
          <button type="button" onClick={() => setTerm('')} className="shrink-0 text-[11px] text-ivory/40">
            مسح
          </button>
        ) : null}
      </label>
      {empty ? <p className="mt-2 text-[11.5px] text-ivory/45">مفيش إعداد بالاسم ده. جرّب كلمة أقصر.</p> : null}
    </div>
  );
}
