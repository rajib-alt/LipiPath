import type { SoundProfile } from '../types';

export type MechanicalKeyKind = 'char' | 'space' | 'backspace' | 'enter';

export interface SoundProfileMeta {
  id: SoundProfile;
  label: string;
  description: string;
}

export const SOUND_PROFILES: Record<SoundProfile, SoundProfileMeta> = {
  tactile: {
    id: 'tactile',
    label: 'Tactile',
    description: 'Balanced bump with soft bottom-out thump (Cherry Brown style)',
  },
  clicky: {
    id: 'clicky',
    label: 'Clicky',
    description: 'Crisp snap click jacket with bright rebound (Cherry Blue style)',
  },
  thocky: {
    id: 'thocky',
    label: 'Thocky',
    description: 'Deep, damped low-mid woody thock (Lubed Linear style)',
  },
};

export const SOUND_PROFILE_LIST: SoundProfileMeta[] = [
  SOUND_PROFILES.tactile,
  SOUND_PROFILES.clicky,
  SOUND_PROFILES.thocky,
];

export interface KeySoundParams {
  noiseFilterFreq: number;
  noiseQ: number;
  noiseGain: number;
  noiseDuration: number;
  clickFreq: number;
  clickGain: number;
  clickDuration: number;
  bodyStartFreq: number;
  bodyEndFreq: number;
  bodyGain: number;
  bodyDuration: number;
  bodyWave: OscillatorType;
  errorToneGain: number;
}

/** Map a DOM KeyboardEvent.code or key string to a mechanical key acoustic category. */
export function classifyMechanicalKey(keyOrCode: string): MechanicalKeyKind {
  if (keyOrCode === 'Space' || keyOrCode === ' ') return 'space';
  if (keyOrCode === 'Backspace') return 'backspace';
  if (keyOrCode === 'Enter') return 'enter';
  return 'char';
}

/** Small deterministic hash offset (-1..1) from a key code so adjacent keys sound distinct. */
export function keyCodePitchOffset(code: string): number {
  if (!code) return 0;
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) | 0;
  }
  return ((Math.abs(hash) % 100) / 50) - 1;
}

/**
 * Pure acoustic parameter computation for unit testing and deterministic synthesis.
 * `jitter` should be in [-1, 1].
 */
export function getKeySoundParams(
  profile: SoundProfile,
  keyKind: MechanicalKeyKind,
  isError: boolean,
  pitchOffset = 0,
  jitter = 0
): KeySoundParams {
  const safePitch = Math.max(-1, Math.min(1, pitchOffset));
  const safeJitter = Math.max(-1, Math.min(1, jitter));
  const pitchFactor = 1 + safePitch * 0.06 + safeJitter * 0.04;

  // Base profile tuning
  const base: KeySoundParams =
    profile === 'clicky'
      ? {
          noiseFilterFreq: 2600,
          noiseQ: 2.2,
          noiseGain: 0.16,
          noiseDuration: 0.022,
          clickFreq: 4200,
          clickGain: 0.14,
          clickDuration: 0.009,
          bodyStartFreq: 420,
          bodyEndFreq: 165,
          bodyGain: 0.06,
          bodyDuration: 0.028,
          bodyWave: 'triangle',
          errorToneGain: 0,
        }
      : profile === 'thocky'
        ? {
            noiseFilterFreq: 980,
            noiseQ: 1.1,
            noiseGain: 0.14,
            noiseDuration: 0.032,
            clickFreq: 1800,
            clickGain: 0.022,
            clickDuration: 0.006,
            bodyStartFreq: 215,
            bodyEndFreq: 88,
            bodyGain: 0.16,
            bodyDuration: 0.046,
            bodyWave: 'sine',
            errorToneGain: 0,
          }
        : {
            // tactile default
            noiseFilterFreq: 1750,
            noiseQ: 1.6,
            noiseGain: 0.15,
            noiseDuration: 0.025,
            clickFreq: 3100,
            clickGain: 0.055,
            clickDuration: 0.007,
            bodyStartFreq: 300,
            bodyEndFreq: 120,
            bodyGain: 0.11,
            bodyDuration: 0.034,
            bodyWave: 'triangle',
            errorToneGain: 0,
          };

  // Key-type acoustic shaping (larger stabilized keys sound deeper & slightly louder)
  if (keyKind === 'space') {
    base.noiseFilterFreq *= 0.62;
    base.noiseDuration *= 1.35;
    base.noiseGain *= 1.15;
    base.bodyStartFreq *= 0.68;
    base.bodyEndFreq *= 0.68;
    base.bodyDuration *= 1.4;
    base.bodyGain *= 1.2;
    base.clickFreq *= 0.72;
  } else if (keyKind === 'enter') {
    base.noiseFilterFreq *= 0.78;
    base.noiseDuration *= 1.2;
    base.bodyStartFreq *= 0.8;
    base.bodyEndFreq *= 0.78;
    base.bodyGain *= 1.1;
  } else if (keyKind === 'backspace') {
    base.noiseFilterFreq *= 0.85;
    base.noiseGain *= 0.88;
    base.bodyStartFreq *= 0.86;
    base.bodyEndFreq *= 0.82;
    base.bodyGain *= 0.92;
    base.clickGain *= 0.65;
  }

  // Apply organic pitch offset + jitter
  base.noiseFilterFreq = Math.round(base.noiseFilterFreq * pitchFactor);
  base.clickFreq = Math.round(base.clickFreq * pitchFactor);
  base.bodyStartFreq = Math.round(base.bodyStartFreq * pitchFactor);
  base.bodyEndFreq = Math.round(base.bodyEndFreq * pitchFactor);

  if (isError) {
    base.bodyStartFreq = Math.round(Math.min(base.bodyStartFreq, 185));
    base.bodyEndFreq = Math.round(Math.min(base.bodyEndFreq, 92));
    base.noiseFilterFreq = Math.round(base.noiseFilterFreq * 0.72);
    base.errorToneGain = 0.065;
  }

  return base;
}

/**
 * Lightweight Web Audio API mechanical keyboard synthesizer (zero external audio files).
 */
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Lightly shaped white noise for realistic plastic keycap acoustics
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = white * 0.78 + last * 0.22;
    last = data[i];
  }
  noiseBuffer = buffer;
  return buffer;
}

export interface PlayMechanicalKeyOptions {
  profile?: SoundProfile;
  isError?: boolean;
  code?: string;
}

/** Play a synthesized mechanical switch press sound. */
export function playKeyFeedback(
  isError = false,
  profile: SoundProfile = 'tactile',
  code = ''
): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const keyKind = classifyMechanicalKey(code);
    const params = getKeySoundParams(
      profile,
      keyKind,
      isError,
      keyCodePitchOffset(code),
      Math.random() * 2 - 1
    );
    const buf = getNoiseBuffer(ctx);

    // 1. Keycap bottom-out / stem friction noise burst
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(params.noiseFilterFreq, now);
    noiseFilter.Q.setValueAtTime(params.noiseQ, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(params.noiseGain, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + params.noiseDuration);
    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + params.noiseDuration + 0.005);

    // 2. Crisp mechanical click transient (strongest on clicky, gentle on tactile)
    if (params.clickGain > 0.005) {
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = buf;
      const clickFilter = ctx.createBiquadFilter();
      clickFilter.type = 'highpass';
      clickFilter.frequency.setValueAtTime(params.clickFreq, now);
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(params.clickGain, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + params.clickDuration);
      clickSrc.connect(clickFilter);
      clickFilter.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickSrc.start(now);
      clickSrc.stop(now + params.clickDuration + 0.004);
    }

    // 3. Switch housing & plate body thock
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = params.bodyWave;
    bodyOsc.frequency.setValueAtTime(params.bodyStartFreq, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(
      Math.max(40, params.bodyEndFreq),
      now + params.bodyDuration
    );
    bodyGain.gain.setValueAtTime(params.bodyGain, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + params.bodyDuration + 0.004);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + params.bodyDuration + 0.006);

    // 4. Subtle muted error bump when typing the wrong key in Guided mode
    if (params.errorToneGain > 0) {
      const errOsc = ctx.createOscillator();
      const errGain = ctx.createGain();
      errOsc.type = 'triangle';
      errOsc.frequency.setValueAtTime(145, now + 0.012);
      errOsc.frequency.exponentialRampToValueAtTime(95, now + 0.065);
      errGain.gain.setValueAtTime(params.errorToneGain, now + 0.012);
      errGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      errOsc.connect(errGain);
      errGain.connect(ctx.destination);
      errOsc.start(now + 0.012);
      errOsc.stop(now + 0.075);
    }
  } catch {
    // Silent fallback when audio is blocked or unsupported
  }
}

/** Play a subtle key-up rebound tick when a key is released. */
export function playKeyRelease(profile: SoundProfile = 'tactile', code = ''): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const keyKind = classifyMechanicalKey(code);
    const freq =
      profile === 'clicky' ? 2800 : profile === 'thocky' ? 1250 : 1950;
    const gainLevel = keyKind === 'space' ? 0.028 : 0.02;
    const duration = keyKind === 'space' ? 0.014 : 0.01;

    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      Math.round(freq * (1 + keyCodePitchOffset(code) * 0.05)),
      now
    );
    filter.Q.setValueAtTime(1.8, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.004);
  } catch {
    // Silent fallback
  }
}
