/**
 * LEDGR sound engine — original Web Audio synthesis only. No audio files, no samples.
 * The AudioContext is created lazily on the first user gesture, so nothing plays
 * before the user has interacted (and nothing plays at all while sound is off).
 */

export type SoundChannel = 'ui' | 'notify';

export type SoundPreset = {
  /** Layers are mixed together; each is one oscillator + envelope + filter. */
  layers: Array<{
    type: OscillatorType;
    from: number;
    to?: number;
    gain: number;
    duration: number;
    delay?: number;
    filter?: { type: BiquadFilterType; frequency: number; q?: number };
  }>;
  channel: SoundChannel;
};

/**
 * Real notification sounds (sfx-kit, CC0) instead of synthesis for the ones a
 * student actually hears. Everything here is one family from the kit's
 * notifications set and normalised to −16 LUFS, so no sound shouts over another.
 */
const SAMPLE_SRC: Record<string, string> = {
  notify: '/sounds/notification-message-in.mp3',
  success: '/sounds/notification-success.mp3',
  failure: '/sounds/notification-error.mp3',
  answerCorrect: '/sounds/notification-attention.mp3',
  answerWrong: '/sounds/notification-error-soft.mp3',
  examStart: '/sounds/notification-message-out.mp3',
  passkeyOk: '/sounds/notification-success-soft.mp3',
  passkeyFail: '/sounds/notification-failure-minor.mp3',
};

const sampleBuffers = new Map<string, AudioBuffer>();
const sampleLoading = new Map<string, Promise<AudioBuffer | null>>();

function loadSample(url: string): Promise<AudioBuffer | null> {
  const cached = sampleBuffers.get(url);
  if (cached) return Promise.resolve(cached);
  const pending = sampleLoading.get(url);
  if (pending) return pending;
  const job = (async () => {
    const audio = ensureContext();
    if (!audio) return null;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const buf = await audio.decodeAudioData(await res.arrayBuffer());
      sampleBuffers.set(url, buf);
      return buf;
    } catch {
      return null;
    } finally {
      sampleLoading.delete(url);
    }
  })();
  sampleLoading.set(url, job);
  return job;
}

/** Warms the cache after the first gesture so the first notification isn't late. */
export function preloadSounds() {
  for (const url of Object.values(SAMPLE_SRC)) void loadSample(url);
}

function playSample(url: string, channel: SoundChannel) {
  const audio = ensureContext();
  const out = master;
  if (!audio || !out) return;
  const start = (buffer: AudioBuffer) => {
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const gain = audio.createGain();
    gain.gain.value = 1;
    src.connect(gain);
    gain.connect(channelGains[channel] ?? out);
    src.start();
  };
  const cached = sampleBuffers.get(url);
  if (cached) {
    start(cached);
    return;
  }
  void loadSample(url).then((buffer) => {
    if (buffer) start(buffer);
  });
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let reverbSend: GainNode | null = null;
const channelGains: Partial<Record<SoundChannel, GainNode>> = {};
const lastPlayed = new Map<string, number>();

const MIN_GAP_MS = 55;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
    if (!ctx) return null;
    master = ctx.createGain();
    master.gain.value = 0.9;
    // gentle top-end roll-off: nothing harsh on a phone speaker
    const tame = ctx.createBiquadFilter();
    tame.type = 'lowpass';
    tame.frequency.value = 7200;
    tame.Q.value = 0.4;
    master.connect(tame);
    tame.connect(ctx.destination);

    // very short room so the sounds have a little space instead of feeling dry
    const convolver = ctx.createConvolver();
    const seconds = 0.26;
    const rate = ctx.sampleRate;
    const impulse = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < data.length; i += 1) {
        const decay = Math.pow(1 - i / data.length, 3.2);
        data[i] = (Math.random() * 2 - 1) * decay * 0.5;
      }
    }
    convolver.buffer = impulse;
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.16;
    reverbSend.connect(convolver);
    convolver.connect(tame);
    for (const channel of ['ui', 'notify'] as SoundChannel[]) {
      const gain = ctx.createGain();
      gain.gain.value = channel === 'ui' ? 0.7 : 0.9;
      gain.connect(master);
      channelGains[channel] = gain;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMasterVolume(value: number) {
  if (!master) return;
  master.gain.value = Math.max(0, Math.min(1, value)) * 0.9;
}

export function setChannelVolume(channel: SoundChannel, value: number) {
  const gain = channelGains[channel];
  if (!gain) return;
  gain.gain.value = Math.max(0, Math.min(1, value));
}

/** 'running' once a real gesture has let the audio context start, otherwise its browser state. */
export function getAudioState(): AudioContextState | 'none' {
  if (!ctx) return 'none';
  return ctx.state;
}

/** Called from a real user gesture so the context is allowed to start. */
export function unlockAudio() {
  ensureContext();
  preloadSounds();
}

export function playSound(name: string, preset: SoundPreset) {
  const audio = ensureContext();
  if (!audio || !master) return;
  const now = performance.now();
  const previous = lastPlayed.get(name) ?? 0;
  if (now - previous < MIN_GAP_MS) return;
  lastPlayed.set(name, now);

  const sampleUrl = SAMPLE_SRC[name];
  if (sampleUrl) {
    playSample(sampleUrl, preset.channel);
    return;
  }

  const target = channelGains[preset.channel] ?? master;
  // human variation: a few cents of detune, a few ms of timing, a little gain
  const detune = (Math.random() * 10 - 5) / 100;
  const humanDelay = Math.random() * 0.012;
  const gainJitter = 0.9 + Math.random() * 0.2;

  for (const layer of preset.layers) {
    const start = audio.currentTime + (layer.delay ?? 0) + humanDelay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = layer.type;
    osc.frequency.setValueAtTime(layer.from * (1 + detune), start);
    if (layer.to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, layer.to * (1 + detune)), start + layer.duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, layer.gain * gainJitter),
      start + Math.min(0.012, layer.duration * 0.25),
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, start + layer.duration);
    let node: AudioNode = gain;
    if (layer.filter) {
      const filter = audio.createBiquadFilter();
      filter.type = layer.filter.type;
      filter.frequency.value = layer.filter.frequency;
      if (layer.filter.q) filter.Q.value = layer.filter.q;
      gain.connect(filter);
      node = filter;
    }
    osc.connect(gain);
    node.connect(target);
    if (reverbSend) node.connect(reverbSend);
    osc.start(start);
    osc.stop(start + layer.duration + 0.02);
  }
}

