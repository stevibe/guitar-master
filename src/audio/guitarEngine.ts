import * as Tone from 'tone';
import { getMidiNumber, getNoteName, midiToFrequency } from '../data/musicTheory';
import type { StringNumber } from '../types/music';

export type GuitarToneMode = 'loading' | 'sampled' | 'synth';

type ToneModeListener = (mode: GuitarToneMode) => void;

const SAMPLE_BASE_URL =
  'https://cdn.jsdelivr.net/gh/nbrosowsky/tonejs-instruments/samples/guitar-acoustic/';

const SAMPLE_URLS: Record<string, string> = {
  E2: 'E2.mp3',
  G2: 'G2.mp3',
  B2: 'B2.mp3',
  D3: 'D3.mp3',
  F3: 'F3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  E4: 'E4.mp3',
  G4: 'G4.mp3',
  B4: 'B4.mp3',
  D5: 'D5.mp3',
};

/**
 * Enhanced Karplus-Strong plucked acoustic guitar buffer generator.
 * Produces warm, organic plucked string sound offline or while soundfont samples load.
 */
function createKarplusStrongBuffer(
  ctx: AudioContext,
  frequency: number,
  durationSec = 2.6,
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const output = buffer.getChannelData(0);

  const exactPeriod = sampleRate / frequency;
  const delayLen = Math.max(2, Math.floor(exactPeriod));
  const frac = exactPeriod - delayLen;

  // Initialize delay line with warm low-pass filtered pluck noise
  const ring = new Float32Array(delayLen);
  let lastNoise = 0;
  // Simulate finger pluck position (~1/6 along string) by comb-shaping excitation
  const pickDelay = Math.max(1, Math.floor(delayLen * 0.16));
  const rawNoise = new Float32Array(delayLen);

  for (let i = 0; i < delayLen; i++) {
    const white = Math.random() * 2 - 1;
    // Gentle 1-pole low-pass to remove harsh metallic hiss
    lastNoise = 0.55 * white + 0.45 * lastNoise;
    rawNoise[i] = lastNoise;
  }

  for (let i = 0; i < delayLen; i++) {
    const comb = i >= pickDelay ? rawNoise[i] - 0.52 * rawNoise[i - pickDelay] : rawNoise[i];
    // Smooth window at edges
    const env = Math.sin((Math.PI * i) / delayLen);
    ring[i] = comb * (0.65 + 0.35 * env);
  }

  // Frequency-dependent decay factor: bass rings longer, treble decays gracefully
  const brightness = Math.min(1, Math.max(0, (frequency - 82) / 500));
  const decay = 0.9968 - brightness * 0.0042;
  const blend = 0.52; // low-pass averaging coefficient

  let idx = 0;
  let prevSample = 0;

  for (let i = 0; i < totalSamples; i++) {
    const nextIdx = (idx + 1) % delayLen;
    // Fractional delay interpolation for spot-on intonation
    const delayed = ring[idx] * (1 - frac) + ring[nextIdx] * frac;
    const filtered = decay * (blend * delayed + (1 - blend) * prevSample);
    prevSample = delayed;
    ring[idx] = filtered;
    idx = nextIdx;

    // Gentle attack smoothing (first 2ms) & tail fade-out
    let amp = 1.0;
    if (i < sampleRate * 0.002) {
      amp = i / (sampleRate * 0.002);
    } else if (i > totalSamples - sampleRate * 0.12) {
      amp = (totalSamples - i) / (sampleRate * 0.12);
    }
    output[i] = filtered * amp * 0.65;
  }

  return buffer;
}

class GuitarAudioEngine {
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private sampler: Tone.Sampler | null = null;
  private toneMode: GuitarToneMode = 'loading';
  private listeners = new Set<ToneModeListener>();

  // Guitar processing chain
  private guitarBus: Tone.Gain | null = null;
  private guitarEQ: Tone.EQ3 | null = null;
  private guitarReverb: Tone.Reverb | null = null;
  private masterComp: Tone.Compressor | null = null;

  // Woodblock metronome synths
  private woodAccentSynth: Tone.Synth | null = null;
  private woodNormalSynth: Tone.Synth | null = null;
  private woodClickNoise: Tone.NoiseSynth | null = null;
  private woodFilter: Tone.Filter | null = null;
  private woodGain: Tone.Gain | null = null;

  // Cached Karplus-Strong AudioBuffers keyed by MIDI note
  private ksCache = new Map<number, AudioBuffer>();

  // Pending timers for chord strum / arpeggio cancellation
  private chordTimers: number[] = [];

  public getToneMode(): GuitarToneMode {
    return this.toneMode;
  }

  public subscribeToneMode(listener: ToneModeListener): () => void {
    this.listeners.add(listener);
    listener(this.toneMode);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setToneMode(mode: GuitarToneMode) {
    if (this.toneMode === mode) return;
    this.toneMode = mode;
    this.listeners.forEach((fn) => fn(mode));
  }

  public async ensureStarted(): Promise<void> {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.setupGraph();
    await this.initPromise;
  }

  private async setupGraph(): Promise<void> {
    this.masterComp = new Tone.Compressor({
      threshold: -14,
      ratio: 3,
      attack: 0.008,
      release: 0.18,
    }).toDestination();

    this.guitarReverb = new Tone.Reverb({
      decay: 1.5,
      preDelay: 0.012,
      wet: 0.18,
    }).connect(this.masterComp);

    this.guitarEQ = new Tone.EQ3({
      low: 2,
      mid: 0.8,
      high: -1.8,
      lowFrequency: 240,
      highFrequency: 3200,
    }).connect(this.guitarReverb);

    this.guitarBus = new Tone.Gain(0.92).connect(this.guitarEQ);

    // Crisp woodblock metronome chain
    this.woodGain = new Tone.Gain(0.85).connect(this.masterComp);
    this.woodFilter = new Tone.Filter({
      type: 'bandpass',
      frequency: 1150,
      Q: 3.2,
    }).connect(this.woodGain);

    this.woodAccentSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: {
        attack: 0.001,
        decay: 0.048,
        sustain: 0,
        release: 0.025,
      },
      volume: -3,
    }).connect(this.woodGain);

    this.woodNormalSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: {
        attack: 0.001,
        decay: 0.042,
        sustain: 0,
        release: 0.022,
      },
      volume: -7,
    }).connect(this.woodGain);

    this.woodClickNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: {
        attack: 0.0008,
        decay: 0.016,
        sustain: 0,
        release: 0.008,
      },
      volume: -14,
    }).connect(this.woodFilter);

    // Attempt to load open-source studio acoustic guitar samples asynchronously
    // Fallback Karplus-Strong synth works immediately while loading or if offline
    this.setToneMode('loading');
    try {
      const sampler = new Tone.Sampler({
        urls: SAMPLE_URLS,
        baseUrl: SAMPLE_BASE_URL,
        release: 1.6,
        volume: -1,
        onload: () => {
          this.setToneMode('sampled');
        },
        onerror: () => {
          this.setToneMode('synth');
        },
      }).connect(this.guitarBus);
      this.sampler = sampler;

      // Safety fallback indicator if CDN takes too long or offline
      window.setTimeout(() => {
        if (this.toneMode === 'loading') {
          this.setToneMode('synth');
        }
      }, 6500);
    } catch {
      this.setToneMode('synth');
    }

    this.initialized = true;
  }

  private playKarplusStrongMidi(midi: number, durationSec: number, velocity: number, time?: number) {
    if (!this.guitarBus) return;
    const rawCtx = Tone.getContext().rawContext as AudioContext;
    let buf = this.ksCache.get(midi);
    if (!buf) {
      buf = createKarplusStrongBuffer(rawCtx, midiToFrequency(midi), 2.7);
      this.ksCache.set(midi, buf);
    }

    const startTime = time ?? rawCtx.currentTime;
    const source = rawCtx.createBufferSource();
    source.buffer = buf;

    const gainNode = rawCtx.createGain();
    const clampedVel = Math.max(0.15, Math.min(1, velocity));
    gainNode.gain.setValueAtTime(clampedVel * 0.95, startTime);

    const releaseStart = startTime + Math.max(0.25, Math.min(durationSec, 2.3));
    gainNode.gain.setValueAtTime(clampedVel * 0.95, releaseStart);
    gainNode.gain.exponentialRampToValueAtTime(0.001, releaseStart + 0.35);

    source.connect(gainNode);
    // Connect raw WebAudio node into Tone.Gain input
    const targetInput = (this.guitarBus.input as unknown as AudioNode);
    gainNode.connect(targetInput);

    source.start(startTime);
    source.stop(releaseStart + 0.4);
  }

  public async playStringFret(
    string: StringNumber,
    fret: number,
    options?: {
      durationSec?: number;
      velocity?: number;
      time?: number;
    },
  ): Promise<void> {
    await this.ensureStarted();
    const durationSec = options?.durationSec ?? 1.8;
    const velocity = options?.velocity ?? 0.85;
    const time = options?.time;

    const midi = getMidiNumber(string, fret);
    const noteName = getNoteName(string, fret);

    if (this.sampler && this.toneMode === 'sampled' && this.sampler.loaded) {
      this.sampler.triggerAttackRelease(noteName, durationSec, time ?? Tone.now(), velocity);
    } else {
      this.playKarplusStrongMidi(midi, durationSec, velocity, time);
    }
  }

  /**
   * Synchronous trigger for lookahead scheduler (assumes ensureStarted() was already called).
   */
  public triggerStringFretAtTime(
    string: StringNumber,
    fret: number,
    time: number,
    durationSec = 1.4,
    velocity = 0.86,
  ): void {
    const midi = getMidiNumber(string, fret);
    const noteName = getNoteName(string, fret);
    if (this.sampler && this.toneMode === 'sampled' && this.sampler.loaded) {
      this.sampler.triggerAttackRelease(noteName, durationSec, time, velocity);
    } else {
      this.playKarplusStrongMidi(midi, durationSec, velocity, time);
    }
  }

  public triggerMetronomeAtTime(accent: boolean, time: number): void {
    if (!this.woodAccentSynth || !this.woodNormalSynth || !this.woodClickNoise) return;
    if (accent) {
      // Crisp high woodblock (accent beat)
      this.woodAccentSynth.triggerAttackRelease('D6', 0.045, time, 0.95);
      this.woodClickNoise.triggerAttackRelease('32n', time, 0.65);
    } else {
      // Lower warm woodblock (regular beat)
      this.woodNormalSynth.triggerAttackRelease('G5', 0.04, time, 0.78);
      this.woodClickNoise.triggerAttackRelease('32n', time, 0.35);
    }
  }

  public cancelChordPlayback(): void {
    this.chordTimers.forEach((id) => window.clearTimeout(id));
    this.chordTimers = [];
  }

  /**
   * Strum chord from bass (string 6) to treble (string 1) with 35ms stagger per string.
   */
  public async playChordStrum(
    notes: Array<{ string: StringNumber; fret: number }>,
    onNoteTrigger?: (string: StringNumber, fret: number) => void,
  ): Promise<void> {
    await this.ensureStarted();
    this.cancelChordPlayback();

    // Sort from thickest string (6) down to thinnest string (1)
    const ordered = [...notes].sort((a, b) => b.string - a.string);
    const now = Tone.now() + 0.02;
    const strumDelaySec = 0.035; // 35ms realistic strum stagger

    ordered.forEach((n, index) => {
      const triggerTime = now + index * strumDelaySec;
      // Subtle human velocity contour across strings
      const vel = 0.78 + (index / Math.max(1, ordered.length - 1)) * 0.14;
      this.triggerStringFretAtTime(n.string, n.fret, triggerTime, 2.3, vel);

      if (onNoteTrigger) {
        const timerId = window.setTimeout(() => {
          onNoteTrigger(n.string, n.fret);
        }, Math.max(0, Math.round(index * 35)));
        this.chordTimers.push(timerId);
      }
    });
  }

  /**
   * Arpeggio playback: plucks each sounded string individually from bass to treble.
   */
  public async playChordArpeggio(
    notes: Array<{ string: StringNumber; fret: number }>,
    onNoteTrigger?: (string: StringNumber, fret: number) => void,
  ): Promise<void> {
    await this.ensureStarted();
    this.cancelChordPlayback();

    const ordered = [...notes].sort((a, b) => b.string - a.string);
    const now = Tone.now() + 0.02;
    const stepSec = 0.25;

    ordered.forEach((n, index) => {
      const triggerTime = now + index * stepSec;
      this.triggerStringFretAtTime(n.string, n.fret, triggerTime, 1.9, 0.86);

      if (onNoteTrigger) {
        const timerId = window.setTimeout(() => {
          onNoteTrigger(n.string, n.fret);
        }, Math.max(0, Math.round(index * 250)));
        this.chordTimers.push(timerId);
      }
    });
  }
}

export const guitarEngine = new GuitarAudioEngine();
