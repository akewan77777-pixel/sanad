'use client';

import { useEffect, useState } from 'react';
import { getAudioState, playSound, preloadSounds, setChannelVolume, setMasterVolume, unlockAudio } from './soundEngine';
import { PRESETS, type SoundName } from './soundPresets';

export type SoundSettings = {
  enabled: boolean;
  master: number;
  ui: number;
  notify: number;
};

export const DEFAULT_SETTINGS: SoundSettings = { enabled: true, master: 0.85, ui: 0.75, notify: 1 };
// One switch per role: the admin's phone can be silent while students still hear
// their notifications, and the other way round.
let scope: 'student' | 'admin' = 'student';
const keyFor = (s: 'student' | 'admin') => `ledgr:sound:${s}`;

export function setSoundScope(next: 'student' | 'admin') {
  if (scope === next) return;
  scope = next;
  hydrated = false;
  current = read();
  hydrated = true;
  applyVolumes(current);
  listeners.forEach((listener) => listener(current));
}
const listeners = new Set<(s: SoundSettings) => void>();
let current: SoundSettings = DEFAULT_SETTINGS;
let hydrated = false;

function read(): SoundSettings {
  try {
    const raw = localStorage.getItem(keyFor(scope)) ?? localStorage.getItem('ledgr:sound');
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SoundSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function getSoundSettings() {
  if (!hydrated && typeof window !== 'undefined') {
    current = read();
    hydrated = true;
  }
  return current;
}

export function updateSoundSettings(patch: Partial<SoundSettings>) {
  current = { ...getSoundSettings(), ...patch };
  hydrated = true;
  try {
    localStorage.setItem(keyFor(scope), JSON.stringify(current));
  } catch {}
  applyVolumes(current);
  listeners.forEach((listener) => listener(current));
}

function applyVolumes(settings: SoundSettings) {
  setMasterVolume(settings.master);
  setChannelVolume('ui', settings.ui);
  setChannelVolume('notify', settings.notify);
}

/** Play a UI sound when sound is enabled. Safe to call from any handler. */
export function play(name: SoundName) {
  // A sound must never break the flow it decorates: a blocked AudioContext,
  // an iOS gesture rule or a missing device all throw here, and the caller
  // would then report a network error for something that already succeeded.
  try {
    const settings = getSoundSettings();
    if (!settings.enabled) return;
    applyVolumes(settings);
    playSound(name, PRESETS[name]);
  } catch {
    /* silence */
  }
}

export function useSoundSettings() {
  const [settings, setSettings] = useState<SoundSettings>(DEFAULT_SETTINGS);
  useEffect(() => {
    const initial = getSoundSettings();
    setSettings(initial);
    const listener = (next: SoundSettings) => setSettings(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return settings;
}

/** Called once on the first gesture: lets the AudioContext start. */
export function installSoundUnlock() {
  if (typeof window === 'undefined') return;
  const onFirstGesture = () => {
    unlockAudio();
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
  window.addEventListener('keydown', onFirstGesture, { once: true });
}
