import { Icon } from './Icons';
import { SOUNDS } from '../sound/soundscapes';
import type { SoundId } from '../state/types';

/** A line for each sound, drawn the way it moves. Nothing here animates faster than breathing. */
function Glyph({ id }: { id?: SoundId }) {
  return (
    <svg className={`sound-glyph sound-glyph--${id ?? 'none'}`} width="34" height="22" viewBox="0 0 34 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      {id === 'rain' && <g className="sound-glyph__fall">{[4, 10, 16, 22, 28].map((x, i) => <path key={x} d={`M${x} ${3 + (i % 2) * 4}v5`} />)}</g>}
      {id === 'tide' && <path className="sound-glyph__sway" d="M1 8c4 0 4 6 8 6s4-6 8-6 4 6 8 6 4-6 8-6M1 16c4 0 4 4 8 4s4-4 8-4 4 4 8 4 4-4 8-4" />}
      {id === 'wind' && <path className="sound-glyph__sway" d="M2 7h18a4 4 0 1 0-4-4M2 12h24a4 4 0 1 1-4 4M2 17h12" />}
      {id === 'room' && <path d="M3 11h28" />}
      {id === 'tone' && <><circle cx="17" cy="11" r="3" /><circle className="sound-glyph__ring" cx="17" cy="11" r="7" /></>}
      {!id && <path d="M5 11h24" strokeDasharray="1 4" />}
    </svg>
  );
}

interface Props {
  label: string;
  value?: SoundId;
  onChange: (id?: SoundId) => void;
  /** Smaller tiles for places that already have a lot going on. */
  dense?: boolean;
}

export function SoundPicker({ label, value, onChange, dense }: Props) {
  const options: { id?: SoundId; name: string; line: string }[] = [{ name: 'Silence', line: 'Just the room' }, ...SOUNDS];
  return (
    <div className={`sounds${dense ? ' sounds--dense' : ''}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id ?? 'silence'} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}>
          <Glyph id={o.id} />
          <span><strong>{o.name}</strong>{!dense && <small>{o.line}</small>}</span>
          {value === o.id && <Icon name="check" size={16} />}
        </button>
      ))}
    </div>
  );
}

export function Volume({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <label className="field volume">
      <span>Volume</span>
      <input type="range" min={0} max={1} step={0.05} value={value} aria-valuetext={`${Math.round(value * 100)} percent`} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
