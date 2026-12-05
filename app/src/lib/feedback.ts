import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { isNative } from '../platform/platform';

let ctx: AudioContext | null = null;

/** A soft struck-metal note, synthesised so the prototype ships no audio files. */
export function chime(strength = 1, soft = false) {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const now = ctx.currentTime;
    const base = soft ? 220 : [523.25, 493.88, 440, 392][Math.min(3, Math.max(0, strength - 1))];
    const partials = soft ? [1, 2.01] : [1, 2.76, 5.4];
    const master = ctx.createGain();
    master.gain.value = soft ? 0.05 : 0.07;
    master.connect(ctx.destination);
    partials.forEach((ratio, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = base * ratio;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(1 / (i * 2.4 + 1), now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9 / (i * 0.9 + 1));
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + 2);
    });
  } catch {
    /* Audio is optional. */
  }
}

export function buzz(pattern: number | number[]) {
  try {
    // A pattern is a moment worth feeling; a single number is a light tap.
    if (isNative()) void Haptics.impact({ style: Array.isArray(pattern) ? ImpactStyle.Medium : ImpactStyle.Light });
    else navigator.vibrate?.(pattern);
  } catch {
    /* Vibration is optional. */
  }
}
