import type { Mood } from '../../state/types';

export const MOODS: Record<Mood, string> = { 1: 'Stormy', 2: 'Choppy', 3: 'Moving', 4: 'Settled', 5: 'Still' };

/** Mood drawn as water: the calmer you felt, the flatter the line. */
export function MoodGlyph({ mood, size = 36 }: { mood: Mood; size?: number }) {
  const amp = [8, 5.5, 3.4, 1.6, 0][mood - 1];
  const waves = [4, 3, 2, 1.5, 1][mood - 1];
  const line = (y: number) => Array.from({ length: 33 }, (_, i) => `${i ? 'L' : 'M'}${i + 2} ${(y + Math.sin((i / 32) * Math.PI * 2 * waves) * amp * 0.7).toFixed(1)}`).join('');
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d={line(13)} /><path d={line(23)} opacity=".55" />
    </svg>
  );
}

export function MoodPicker({ value, onChange }: { value?: Mood; onChange: (m: Mood) => void }) {
  return (
    <div className="moods" role="group" aria-label="How did you feel afterwards?">
      {([1, 2, 3, 4, 5] as Mood[]).map((m) => (
        <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(m)}>
          <MoodGlyph mood={m} /><span>{MOODS[m]}</span>
        </button>
      ))}
    </div>
  );
}
