import { audioContext } from '../lib/audio';
import type { SoundId } from '../state/types';

/**
 * Every sound is made on the phone from filtered noise and a few sine waves, so there is nothing to
 * download, nothing to license, and no loop to hear repeating.
 */
export const SOUNDS: { id: SoundId; name: string; line: string }[] = [
  { id: 'rain', name: 'Rain', line: 'Soft, steady rain' },
  { id: 'tide', name: 'Tide', line: 'Slow waves, in and out' },
  { id: 'wind', name: 'Wind', line: 'Air through the trees' },
  { id: 'room', name: 'Quiet room', line: 'A low, even hush' },
  { id: 'tone', name: 'Low tone', line: 'A warm hum, a distant bell' },
];

type Built = () => void; // stops anything the sound scheduled for itself

const buffers = new WeakMap<AudioContext, Record<'pink' | 'brown', AudioBuffer>>();

function noise(ctx: AudioContext, kind: 'pink' | 'brown'): AudioBuffer {
  let cached = buffers.get(ctx);
  if (!cached) {
    const make = (brown: boolean) => {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 12, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        if (brown) {
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.5;
        } else {
          b0 = 0.99886 * b0 + white * 0.0555179; b1 = 0.99332 * b1 + white * 0.0750759; b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856; b4 = 0.55 * b4 + white * 0.5329522; b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
        }
      }
      return buffer;
    };
    cached = { pink: make(false), brown: make(true) };
    buffers.set(ctx, cached);
  }
  return cached[kind];
}

const source = (ctx: AudioContext, kind: 'pink' | 'brown') => {
  const node = ctx.createBufferSource();
  node.buffer = noise(ctx, kind);
  node.loop = true;
  node.start(0, Math.random() * 10);
  return node;
};

const filter = (ctx: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7) => {
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = frequency; f.Q.value = q;
  return f;
};

const gain = (ctx: AudioContext, value: number) => {
  const g = ctx.createGain();
  g.gain.value = value;
  return g;
};

/** A slow oscillation added to a parameter: `depth` either side of whatever the parameter already holds. */
function sway(ctx: AudioContext, param: AudioParam, hz: number, depth: number, phase = 0) {
  const lfo = ctx.createOscillator();
  lfo.frequency.value = hz;
  const amount = gain(ctx, depth);
  lfo.connect(amount).connect(param);
  lfo.start(ctx.currentTime + phase);
}

function rain(ctx: AudioContext, out: AudioNode): Built {
  const bed = filter(ctx, 'highpass', 600);
  source(ctx, 'pink').connect(bed).connect(filter(ctx, 'lowpass', 9000)).connect(gain(ctx, 0.5)).connect(out);
  const body = gain(ctx, 0.28);
  source(ctx, 'brown').connect(filter(ctx, 'lowpass', 900)).connect(body).connect(out);
  sway(ctx, body.gain, 0.05, 0.05);
  // Single drops landing nearby, at uneven intervals.
  let timer = 0;
  const drop = () => {
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noise(ctx, 'pink');
    const band = filter(ctx, 'bandpass', 1800 + Math.random() * 4200, 7);
    const env = gain(ctx, 0);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.1 + Math.random() * 0.25, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0008, t + 0.05 + Math.random() * 0.05);
    s.connect(band).connect(env).connect(out);
    s.start(t, Math.random() * 10, 0.15);
    timer = window.setTimeout(drop, 25 + Math.random() * 190);
  };
  drop();
  return () => window.clearTimeout(timer);
}

function tide(ctx: AudioContext, out: AudioNode): Built {
  const low = filter(ctx, 'lowpass', 500, 0.5);
  const swell = gain(ctx, 0.5);
  source(ctx, 'brown').connect(low).connect(swell).connect(out);
  sway(ctx, low.frequency, 0.085, 420);
  sway(ctx, swell.gain, 0.085, 0.38);
  // Foam: a hiss that arrives just after each wave crests.
  const foam = gain(ctx, 0.07);
  source(ctx, 'pink').connect(filter(ctx, 'highpass', 2400)).connect(filter(ctx, 'lowpass', 7500)).connect(foam).connect(out);
  sway(ctx, foam.gain, 0.085, 0.06, 2.2);
  return () => {};
}

function wind(ctx: AudioContext, out: AudioNode): Built {
  const band = filter(ctx, 'bandpass', 600, 0.9);
  const level = gain(ctx, 0.55);
  source(ctx, 'pink').connect(band).connect(level).connect(out);
  sway(ctx, band.frequency, 0.063, 260);
  sway(ctx, band.frequency, 0.117, 140, 1.3);
  sway(ctx, level.gain, 0.047, 0.25);
  return () => {};
}

function room(ctx: AudioContext, out: AudioNode): Built {
  source(ctx, 'brown').connect(filter(ctx, 'lowpass', 420)).connect(gain(ctx, 0.9)).connect(out);
  source(ctx, 'pink').connect(filter(ctx, 'lowpass', 1100)).connect(gain(ctx, 0.12)).connect(out);
  return () => {};
}

function tone(ctx: AudioContext, out: AudioNode): Built {
  const warm = filter(ctx, 'lowpass', 900);
  warm.connect(out);
  [[110, 0.5, 19], [164.8, 0.28, 27], [220, 0.2, 23], [329.6, 0.07, 31]].forEach(([hz, level, period], i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = hz; osc.detune.value = (Math.random() - 0.5) * 8;
    const g = gain(ctx, level);
    osc.connect(g).connect(warm);
    sway(ctx, g.gain, 1 / period, level * 0.45, i);
    osc.start();
  });
  // A distant bell, rarely.
  const strike = () => {
    const t = ctx.currentTime;
    [1, 2.76, 5.4].forEach((ratio, i) => {
      const o = ctx.createOscillator();
      const g = gain(ctx, 0);
      o.frequency.value = 440 * ratio;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05 / (i + 1), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0003, t + 9 / (i + 1));
      o.connect(g).connect(out);
      o.start(t); o.stop(t + 10);
    });
  };
  let timer = window.setTimeout(function again() { strike(); timer = window.setTimeout(again, 22_000 + Math.random() * 20_000); }, 7000);
  return () => window.clearTimeout(timer);
}

const BUILD: Record<SoundId, (ctx: AudioContext, out: AudioNode) => Built> = { rain, tide, wind, room, tone };

/** Measured so that each sound sits at about the same loudness as the others. */
const TRIM: Record<SoundId, number> = { rain: 1.25, tide: 0.8, wind: 2.5, room: 0.6, tone: 0.25 };

/** Gentle at every setting: the top of the slider is still a quiet room. */
const level = (id: SoundId, volume: number) => (0.02 + 0.3 * volume * volume) * TRIM[id];

class Engine {
  private current?: { id: SoundId; master: GainNode; stopScheduling: Built };
  private previewTimer = 0;
  /** Set while a session owns the sound, so previews elsewhere don't cut across it. */
  locked = false;

  get playing(): SoundId | undefined { return this.current?.id; }

  play(id: SoundId, volume: number, fade = 3) {
    const ctx = audioContext();
    if (!ctx) return;
    this.stop(1);
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const stopScheduling = BUILD[id](ctx, master);
    master.gain.setTargetAtTime(level(id, volume), ctx.currentTime, fade / 3);
    this.current = { id, master, stopScheduling };
  }

  setVolume(volume: number) {
    const ctx = audioContext();
    if (ctx && this.current) this.current.master.gain.setTargetAtTime(level(this.current.id, volume), ctx.currentTime, 0.3);
  }

  stop(fade = 3) {
    window.clearTimeout(this.previewTimer);
    const cur = this.current;
    const ctx = audioContext();
    this.current = undefined;
    if (!cur || !ctx) return;
    cur.stopScheduling();
    cur.master.gain.setTargetAtTime(0, ctx.currentTime, fade / 4);
    // Sources are released once the fade is inaudible.
    window.setTimeout(() => cur.master.disconnect(), fade * 1000 + 200);
  }

  /** A few seconds of a sound, to choose by ear. Does nothing while a session is using the sound. */
  preview(id: SoundId, volume: number) {
    if (this.locked) return;
    this.play(id, volume, 1);
    this.previewTimer = window.setTimeout(() => this.stop(1.5), 4500);
  }
}

export const engine = new Engine();
