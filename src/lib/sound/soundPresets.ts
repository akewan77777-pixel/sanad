/**
 * LEDGR sound design system.
 * One key, one scale (D minor pentatonic: D F G A C), one soft timbre family
 * (sine + triangle, fast attack, natural decay). No square, no saw, no music.
 */
import type { SoundPreset } from './soundEngine';

const D4 = 293.66;
const F4 = 349.23;
const G4 = 392.0;
const A4 = 440.0;
const C5 = 523.25;
const D5 = 587.33;
const F5 = 698.46;
const G5 = 783.99;
const A5 = 880.0;

/** Every preset below uses only these notes, so any two sounds stay consonant. */
export const SCALE = { D4, F4, G4, A4, C5, D5, F5, G5, A5 };

export const PRESETS: Record<string, SoundPreset> = {
  // navigation & structure
  navigate: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: D4, to: A4, gain: 0.05, duration: 0.3, filter: { type: 'lowpass', frequency: 2400 } },
      { type: 'triangle', from: D5, gain: 0.014, duration: 0.2, delay: 0.04 },
    ],
  },
  tab: {
    channel: 'ui',
    layers: [
      { type: 'triangle', from: G4, to: A4, gain: 0.042, duration: 0.15 },
      { type: 'sine', from: C5, gain: 0.016, duration: 0.12, delay: 0.03 },
    ],
  },
  menuOpen: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: D4, gain: 0.045, duration: 0.14 },
      { type: 'sine', from: G4, gain: 0.03, duration: 0.16, delay: 0.045 },
    ],
  },
  menuClose: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: G4, gain: 0.04, duration: 0.13 },
      { type: 'sine', from: D4, gain: 0.03, duration: 0.15, delay: 0.04 },
    ],
  },
  modalOpen: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: D4, gain: 0.04, duration: 0.16 },
      { type: 'sine', from: F4, gain: 0.032, duration: 0.18, delay: 0.05 },
      { type: 'triangle', from: A4, gain: 0.02, duration: 0.2, delay: 0.1 },
    ],
  },
  modalClose: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: A4, gain: 0.036, duration: 0.15 },
      { type: 'sine', from: F4, gain: 0.03, duration: 0.17, delay: 0.05 },
      { type: 'sine', from: D4, gain: 0.026, duration: 0.19, delay: 0.1 },
    ],
  },
  assistant: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: F5, gain: 0.028, duration: 0.22 },
      { type: 'sine', from: A5, gain: 0.022, duration: 0.24, delay: 0.06 },
      { type: 'triangle', from: C5, gain: 0.02, duration: 0.26, delay: 0.12 },
    ],
  },

  // direct interaction
  click: {
    channel: 'ui',
    layers: [
      { type: 'triangle', from: D5, gain: 0.05, duration: 0.07 },
      { type: 'sine', from: A4, gain: 0.02, duration: 0.09 },
    ],
  },
  hover: {
    channel: 'ui',
    layers: [{ type: 'sine', from: A5, gain: 0.007, duration: 0.05 }],
  },
  icon: {
    channel: 'ui',
    layers: [
      { type: 'triangle', from: F5, gain: 0.03, duration: 0.08 },
      { type: 'sine', from: C5, gain: 0.018, duration: 0.1, delay: 0.02 },
    ],
  },
  copy: {
    channel: 'ui',
    layers: [
      { type: 'triangle', from: A5, gain: 0.028, duration: 0.06 },
      { type: 'sine', from: D5, gain: 0.022, duration: 0.1, delay: 0.045 },
    ],
  },
  theme: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: G4, to: D5, gain: 0.042, duration: 0.26, filter: { type: 'lowpass', frequency: 2200 } },
      { type: 'triangle', from: A4, gain: 0.016, duration: 0.2, delay: 0.05 },
    ],
  },

  // exam & content
  answerSelect: {
    channel: 'ui',
    layers: [
      { type: 'triangle', from: F4, gain: 0.04, duration: 0.08 },
      { type: 'sine', from: C5, gain: 0.014, duration: 0.09, delay: 0.02 },
    ],
  },
  answerCorrect: {
    channel: 'notify',
    layers: [
      { type: 'triangle', from: D5, gain: 0.05, duration: 0.1 },
      { type: 'triangle', from: F5, gain: 0.045, duration: 0.11, delay: 0.055 },
      { type: 'sine', from: A5, gain: 0.04, duration: 0.24, delay: 0.11 },
      { type: 'sine', from: D5, gain: 0.018, duration: 0.26, delay: 0.13 },
    ],
  },
  answerWrong: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: A4, gain: 0.05, duration: 0.14 },
      { type: 'triangle', from: F4, gain: 0.042, duration: 0.16, delay: 0.06 },
      { type: 'sine', from: D4, gain: 0.038, duration: 0.22, delay: 0.12, filter: { type: 'lowpass', frequency: 1100 } },
    ],
  },
  examStart: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: D4, gain: 0.042, duration: 0.16 },
      { type: 'sine', from: G4, gain: 0.038, duration: 0.17, delay: 0.07 },
      { type: 'triangle', from: A4, gain: 0.034, duration: 0.18, delay: 0.14 },
      { type: 'sine', from: D5, gain: 0.028, duration: 0.24, delay: 0.21 },
    ],
  },
  examEnd: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: D5, gain: 0.042, duration: 0.18 },
      { type: 'sine', from: A4, gain: 0.036, duration: 0.2, delay: 0.08 },
      { type: 'triangle', from: F4, gain: 0.032, duration: 0.22, delay: 0.16 },
      { type: 'sine', from: D4, gain: 0.03, duration: 0.3, delay: 0.24 },
    ],
  },
  upload: {
    channel: 'notify',
    layers: [
      { type: 'triangle', from: F4, gain: 0.036, duration: 0.12 },
      { type: 'triangle', from: G4, gain: 0.034, duration: 0.13, delay: 0.06 },
      { type: 'sine', from: A4, gain: 0.03, duration: 0.18, delay: 0.12 },
    ],
  },
  submit: {
    channel: 'notify',
    layers: [
      { type: 'triangle', from: D5, gain: 0.044, duration: 0.12 },
      { type: 'sine', from: A5, gain: 0.036, duration: 0.24, delay: 0.08 },
    ],
  },
  success: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: F5, gain: 0.045, duration: 0.18 },
      { type: 'sine', from: A5, gain: 0.038, duration: 0.26, delay: 0.09 },
    ],
  },
  failure: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: G4, gain: 0.04, duration: 0.18 },
      { type: 'sine', from: D4, gain: 0.034, duration: 0.24, delay: 0.09, filter: { type: 'lowpass', frequency: 1000 } },
    ],
  },
  /** Fingerprint accepted: a short bright three-note rise, clean and finished. */
  passkeyOk: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: D5, gain: 0.040, duration: 0.13 },
      { type: 'sine', from: F5, gain: 0.036, duration: 0.14, delay: 0.06 },
      { type: 'sine', from: A5, gain: 0.034, duration: 0.30, delay: 0.12 },
      { type: 'triangle', from: G5, gain: 0.010, duration: 0.22, delay: 0.12, filter: { type: 'lowpass', frequency: 5200 } },
    ],
  },
  /** Fingerprint refused: low, falling, closed — the opposite shape of the accepted sound. */
  passkeyFail: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: A4, to: G4, gain: 0.046, duration: 0.26, filter: { type: 'lowpass', frequency: 1200, q: 0.7 } },
      { type: 'triangle', from: G4, gain: 0.026, duration: 0.34, delay: 0.10, filter: { type: 'lowpass', frequency: 700 } },
      { type: 'sine', from: D4, gain: 0.020, duration: 0.30, delay: 0.18, filter: { type: 'lowpass', frequency: 500 } },
    ],
  },
  /** A failed sign-in: one low, dark tone that settles downwards, like cold setting in. */
  freeze: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: G4, to: D4, gain: 0.05, duration: 0.52, filter: { type: 'lowpass', frequency: 760, q: 0.6 } },
      { type: 'triangle', from: D4, gain: 0.022, duration: 0.44, delay: 0.06, filter: { type: 'lowpass', frequency: 560 } },
      { type: 'sine', from: F4, gain: 0.016, duration: 0.3, delay: 0.16, filter: { type: 'lowpass', frequency: 900 } },
    ],
  },
  /** The ice letting go on the first keystroke: airy, barely there. */
  thaw: {
    channel: 'ui',
    layers: [
      { type: 'sine', from: C5, to: D5, gain: 0.012, duration: 0.3, filter: { type: 'lowpass', frequency: 3200 } },
      { type: 'triangle', from: A5, gain: 0.006, duration: 0.18, delay: 0.05 },
    ],
  },
  load: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: C5, gain: 0.032, duration: 0.14 },
      { type: 'sine', from: D5, gain: 0.028, duration: 0.18, delay: 0.06 },
    ],
  },
  notify: {
    channel: 'notify',
    layers: [
      { type: 'sine', from: A5, gain: 0.034, duration: 0.16 },
      { type: 'sine', from: D5, gain: 0.03, duration: 0.26, delay: 0.08 },
    ],
  },
};

export type SoundName = keyof typeof PRESETS;
export const SOUND_ORDER = Object.keys(PRESETS) as SoundName[];
