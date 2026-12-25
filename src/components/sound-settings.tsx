'use client';

import { useEffect, useState } from 'react';
import { installSoundUnlock, play, setSoundScope, useSoundSettings, updateSoundSettings, DEFAULT_SETTINGS } from '../lib/sound/soundSettings';
import { SOUND_ORDER } from '../lib/sound/soundPresets';

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-[11.5px] text-ivory/60">
        <span>{label}</span>
        <span className="num">{Math.round(value * 100)}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ivory/15 accent-[#244BFF]"
        aria-label={label}
      />
    </label>
  );
}

export function SoundSettings({ scope = 'student' }: { scope?: 'student' | 'admin' } = {}) {
  const settings = useSoundSettings();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    installSoundUnlock();
  }, []);

  useEffect(() => {
    setSoundScope(scope);
  }, [scope]);

  const toggle = () => {
    updateSoundSettings({ enabled: !settings.enabled });
    if (!settings.enabled) {
      // first enable: play the signature click so the user hears what they turned on
      setTimeout(() => play('click'), 60);
    }
  };

  return (
    <section className="sand relative mt-12 overflow-hidden rounded-[28px] p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-black text-ivory">الصوت</h2>
          <p className="mt-1 text-[11.5px] leading-6 text-ivory/50">
            {settings.enabled ? 'الأصوات مفتوحة، وستُحفظ بعد إغلاق التطبيق.' : 'الأصوات مطفأة. اضغط المفتاح لتشغيلها.'}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          role="switch"
          aria-checked={settings.enabled}
          aria-label="الصوت"
          className={`relative h-11 w-[74px] shrink-0 rounded-full border transition-colors duration-300 ${
            settings.enabled
              ? 'border-transparent bg-[linear-gradient(120deg,#244BFF,#7656DB)]'
              : 'border-ivory/20 bg-ivory/10'
          }`}
        >
          <span
            className={`absolute top-1 h-9 w-9 rounded-full transition-all duration-300 ${
              settings.enabled ? 'right-1 bg-ivory shadow-[0_6px_18px_-6px_rgba(0,0,0,.8)]' : 'right-[34px] bg-ivory/70'
            }`}
          />
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-ivory/12 bg-ivory/[0.03]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="sound-details"
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-ivory/[0.05]"
        >
          <span className="flex items-center gap-2 text-[12.5px] font-bold text-ivory">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-ivory/60" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M4 6h9M4 12h16M4 18h9" />
              <circle cx="17" cy="6" r="2" />
              <circle cx="17" cy="18" r="2" />
            </svg>
            تفاصيل الصوت
          </span>
          <span className="flex items-center gap-2">
            <span className="text-[10.5px] text-ivory/50">{open ? 'إخفاء' : 'المستوى والنغمات'}</span>
            <svg
              viewBox="0 0 24 24"
              className={`h-4 w-4 text-ivory/70 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
        <div id="sound-details" hidden={!open} className={`grid gap-4 border-t border-ivory/10 px-4 py-4 sm:grid-cols-3 ${settings.enabled ? '' : 'pointer-events-none opacity-45'}`}>
          <Slider label="الصوت العام" value={settings.master} onChange={(master) => updateSoundSettings({ master })} />
          <Slider label="أصوات الواجهة" value={settings.ui} onChange={(ui) => updateSoundSettings({ ui })} />
          <Slider label="أصوات التنبيه" value={settings.notify} onChange={(notify) => updateSoundSettings({ notify })} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              // play every sound in order so the whole family can be judged at once
              SOUND_ORDER.forEach((name, index) => {
                window.setTimeout(() => play(name), index * 420);
              });
            }}
            disabled={!settings.enabled}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-ivory/30 bg-ivory/10 px-4 text-[12px] font-bold text-ivory transition-colors hover:bg-ivory/15 disabled:opacity-40"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 9v6h3l5 4V5L8 9H5Z" />
              <path d="M17 9a4 4 0 0 1 0 6" />
            </svg>
            تجربة كل الأصوات
          </button>
          <button
            type="button"
            onClick={() => updateSoundSettings({ enabled: !settings.enabled })}
            aria-pressed={!settings.enabled}
            className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[12px] font-bold transition-colors ${
              settings.enabled
                ? 'border-ivory/30 bg-ivory/10 text-ivory hover:bg-ivory/15'
                : 'border-emerald/45 bg-emerald/15 text-emerald-soft'
            }`}
          >
            {settings.enabled ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M5 9v6h3l5 4V5L8 9H5Z" />
                <path d="m16 9 5 6M21 9l-5 6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="m5 12 5 5L20 7" />
              </svg>
            )}
            {settings.enabled ? 'كتم' : 'مكتوم'}
          </button>
          <button
            type="button"
            onClick={() => updateSoundSettings(DEFAULT_SETTINGS)}
            className="inline-flex h-10 items-center rounded-full border border-ivory/30 bg-ivory/10 px-4 text-[12px] font-bold text-ivory transition-colors hover:bg-ivory/15"
          >
            إعادة الضبط
          </button>
        </div>
      </div>
    </section>
  );
}
