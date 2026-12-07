import { clock } from '../lib/time';
import type { Occurrence, OccurrenceState } from './plan';
import type { SessionKind } from '../state/types';

export const KIND_COLOR: Record<SessionKind, string> = {
  Studying: 'var(--peacock)',
  Working: 'var(--bronze)',
  Reading: 'var(--straw)',
  Exercising: 'var(--ice-strong)',
  'Winding down': 'var(--plum)',
};

const C = 150;
const point = (minutes: number, r: number) => {
  const a = (minutes / 1440) * Math.PI * 2;
  return `${(C + r * Math.sin(a)).toFixed(1)} ${(C - r * Math.cos(a)).toFixed(1)}`;
};
const minutesOf = (t: number) => new Date(t).getHours() * 60 + new Date(t).getMinutes();

interface Props {
  occurrences: (Occurrence & { state: OccurrenceState })[];
  /** Urges recorded in each hour of the day: faintly tinted so the hardest hours show where a plan helps. */
  hours: number[];
  now: number;
  /** The hardest stretch with nothing planned, drawn as a dashed invitation. */
  open?: { from: number; to: number } | null;
  next?: Occurrence | null;
}

/** The day as a clock face: when urges gather inside, what is set aside around it. */
export function DayDial({ occurrences, hours, now, open, next }: Props) {
  const max = Math.max(1, ...hours);
  const petal = (h: number, outer: number) => {
    const a = h * 60 + 2;
    const b = (h + 1) * 60 - 2;
    return `M${point(a, 64)}L${point(a, outer)}A${outer} ${outer} 0 0 1 ${point(b, outer)}L${point(b, 64)}A64 64 0 0 0 ${point(a, 64)}Z`;
  };
  const arc = (from: number, to: number, r: number) => `M${point(from, r)}A${r} ${r} 0 ${((to - from + 1440) % 1440) > 720 ? 1 : 0} 1 ${point(to % 1440, r)}`;
  const label = occurrences.length ? `${occurrences.length} planned today: ${occurrences.map((o) => `${o.block.kind} at ${clock(o.start)}`).join(', ')}` : 'Nothing planned today';

  return (
    <svg className="daydial" viewBox="0 0 300 300" role="img" aria-label={label}>
      {Array.from({ length: 24 }, (_, h) => (
        <line key={h} x1={point(h * 60, h % 6 ? 136 : 132).split(' ')[0]} y1={point(h * 60, h % 6 ? 136 : 132).split(' ')[1]} x2={point(h * 60, 141).split(' ')[0]} y2={point(h * 60, 141).split(' ')[1]} className="daydial__tick" />
      ))}
      {[[0, '00'], [360, '06'], [720, '12'], [1080, '18']].map(([m, text]) => {
        const [x, y] = point(m as number, 123).split(' ');
        return <text key={text} x={x} y={Number(y) + 4} textAnchor="middle" className="daydial__label">{text}</text>;
      })}
      <circle cx={C} cy={C} r="104" className="daydial__track" />
      {hours.map((n, h) => n > 0 && <path key={h} d={petal(h, 66 + (n / max) * 28)} className="daydial__heat" style={{ opacity: 0.18 + 0.5 * (n / max) }} />)}
      {open && <path d={arc(open.from * 60, (open.to === 0 ? 24 : open.to) * 60, 104)} className="daydial__open" />}
      {occurrences.map((o) => (
        <path
          key={o.block.id}
          d={arc(minutesOf(o.start), minutesOf(o.end), 104)}
          className={`daydial__block is-${o.state}`}
          style={{ stroke: KIND_COLOR[o.block.kind] }}
        />
      ))}
      <circle cx={point(minutesOf(now), 138).split(' ')[0]} cy={point(minutesOf(now), 138).split(' ')[1]} r="5" className="daydial__now" />
      <text x={C} y={C + 2} textAnchor="middle" className="daydial__time">{next ? clock(next.start) : 'Open'}</text>
      <text x={C} y={C + 24} textAnchor="middle" className="daydial__kind">{next ? next.block.kind : 'day'}</text>
    </svg>
  );
}
