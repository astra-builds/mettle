import { intensityColor, TEMPER } from '../../lib/temper';
import { sessionMs } from '../../state/selectors';
import type { Session, UrgeEvent } from '../../state/types';

const position = (s: Session, at: number, span: number) => Math.min(1, Math.max(0, (at - s.startedAt) / span));

/** A session read left to right, with each urge where it happened. */
export function Timeline({ session, events }: { session: Session; events: UrgeEvent[] }) {
  const span = Math.max(1, (session.endedAt ?? Date.now()) - session.startedAt);
  return (
    <span className="timeline" aria-hidden="true">
      {events.map((e) => <i key={e.id} className={e.resisted ? '' : 'is-slip'} style={{ left: `${position(session, e.at, span) * 100}%`, '--c': e.resisted ? intensityColor(e.intensity) : TEMPER.slip } as React.CSSProperties} />)}
    </span>
  );
}

/** The running session as a clock face: the arc is time passed, each bead an urge. */
export function Dial({ session, events, now, children }: { session: Session; events: UrgeEvent[]; now: number; children: React.ReactNode }) {
  const planned = (session.plannedMin ?? 60) * 60_000;
  const done = sessionMs(session, now);
  const span = Math.max(planned, done);
  const R = 132;
  const C = 2 * Math.PI * R;
  const at = (f: number) => [150 + R * Math.sin(f * 2 * Math.PI), 150 - R * Math.cos(f * 2 * Math.PI)];
  return (
    <div className="dial">
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <defs>
          <linearGradient id="heat" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#dfc06c" /><stop offset=".35" stopColor="#bd7c45" /><stop offset=".65" stopColor="#835684" /><stop offset="1" stopColor="#7fadc4" />
          </linearGradient>
        </defs>
        {Array.from({ length: 60 }, (_, i) => <line key={i} x1="150" y1="3" x2="150" y2={i % 5 ? 7 : 11} transform={`rotate(${i * 6} 150 150)`} className="dial__tick" />)}
        <circle cx="150" cy="150" r={R} className="dial__track" />
        <circle cx="150" cy="150" r={R} className="dial__arc" stroke="url(#heat)" strokeDasharray={`${Math.max(0.5, (done / span) * C)} ${C}`} transform="rotate(-90 150 150)" />
        {events.map((e) => {
          const [x, y] = at(Math.min(0.999, Math.max(0, (e.at - session.startedAt - session.pausedMs) / span)));
          return <circle key={e.id} cx={x} cy={y} r="8" className={`dial__bead${e.resisted ? '' : ' is-slip'}`} style={{ fill: e.resisted ? intensityColor(e.intensity) : undefined }} />;
        })}
      </svg>
      <div className="dial__core">{children}</div>
    </div>
  );
}
