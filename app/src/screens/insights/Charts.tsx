import { useState } from 'react';
import { plural, relativeDay, weekdayLetter } from '../../lib/time';

interface Day { day: number; urges: number; resisted: number; gaveIn: number }

export function Bars({ days }: { days: Day[] }) {
  const [picked, setPicked] = useState(days.length - 1);
  const max = Math.max(4, ...days.map((d) => d.urges));
  const d = days[picked];
  return (
    <figure className="bars">
      <div className="bars__plot" style={{ gridTemplateColumns: `repeat(${days.length}, 1fr)` }}>
        {days.map((x, i) => (
          <button key={x.day} type="button" aria-pressed={i === picked} aria-label={`${relativeDay(x.day)}: ${x.resisted} resisted, ${x.gaveIn} gave in`} onClick={() => setPicked(i)}>
            <span className="bars__stack">
              <i className="bars__slip" style={{ height: `${(x.gaveIn / max) * 100}%` }} />
              <i className="bars__held" style={{ height: `${(x.resisted / max) * 100}%` }} />
            </span>
            <span>{weekdayLetter(x.day)}</span>
          </button>
        ))}
      </div>
      <figcaption>
        <strong>{relativeDay(d.day)}</strong>
        <span><i className="key key--held" />{d.resisted} resisted</span>
        <span><i className="key key--slip" />{d.gaveIn} gave in</span>
      </figcaption>
    </figure>
  );
}

export function Ranked({ items, unit }: { items: { name: string; count: number }[]; unit: string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  if (!items.length) return <p className="muted">Nothing to compare yet.</p>;
  return (
    <ul className="ranked">
      {items.map((i, n) => (
        <li key={i.name}>
          <span>{i.name}</span><span>{plural(i.count, unit)}</span>
          <i style={{ width: `${(i.count / max) * 100}%`, '--n': n } as React.CSSProperties} />
        </li>
      ))}
    </ul>
  );
}

export function Meter({ value, label }: { value: number; label: string }) {
  const v = Math.min(1, Math.max(0, value));
  return (
    <div className="meter">
      <div role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}><i style={{ width: `${v * 100}%` }} /></div>
      <small>{label}</small>
    </div>
  );
}

/** Twenty-four hours as a clock face, longer petals where urges gather. */
export function HourDial({ hours }: { hours: number[] }) {
  const max = Math.max(1, ...hours);
  const peak = hours.indexOf(Math.max(...hours));
  const arc = (h: number, r: number) => {
    const point = (a: number, radius: number) => `${(150 + radius * Math.sin(a)).toFixed(1)} ${(150 - radius * Math.cos(a)).toFixed(1)}`;
    const a = (h / 24) * Math.PI * 2 + 0.018;
    const b = ((h + 1) / 24) * Math.PI * 2 - 0.018;
    return `M${point(a, 46)}L${point(a, r)}A${r} ${r} 0 0 1 ${point(b, r)}L${point(b, 46)}A46 46 0 0 0 ${point(a, 46)}Z`;
  };
  const color = (v: number) => (v > 0.75 ? '#3c5a98' : v > 0.5 ? '#835684' : v > 0.25 ? '#bd7c45' : '#dfc06c');
  return (
    <svg className="hourdial" viewBox="0 0 300 300" role="img" aria-label={`Urges by hour of day. Most arrive around ${peak}:00.`}>
      <circle cx="150" cy="150" r="118" className="hourdial__guide" />
      <circle cx="150" cy="150" r="82" className="hourdial__guide" />
      {hours.map((n, h) => <path key={h} d={arc(h, n ? 52 + (n / max) * 66 : 49)} fill={n ? color(n / max) : 'var(--line)'} />)}
      {[[0, '00', 150, 18], [6, '06', 284, 154], [12, '12', 150, 291], [18, '18', 16, 154]].map(([k, text, x, y]) => <text key={k} x={x} y={y} textAnchor="middle">{text}</text>)}
      <text x="150" y="147" textAnchor="middle" className="hourdial__peak">{String(peak).padStart(2, '0')}:00</text>
      <text x="150" y="167" textAnchor="middle">peak</text>
    </svg>
  );
}
