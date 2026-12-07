import { KIND_COLOR, DayDial } from '../../plan/DayDial';
import { Section } from '../../components/ui';
import { clock, longDate, plural, startOfDay } from '../../lib/time';
import { daysLabel, nextBlock, occurrences, stateOf, unprotectedWindow } from '../../plan/plan';
import { useNav } from '../../state/nav';
import { byHour } from '../../state/selectors';
import { useStore } from '../../state/store';
import { useNow } from './useNow';

/** Time set aside in advance. It only ever becomes a session: no tasks, no due dates, nothing overdue. */
export function Plan() {
  const { data } = useStore();
  const nav = useNav();
  const now = useNow(30_000);
  const today = occurrences(data.plans, startOfDay(now)).map((o) => ({ ...o, state: stateOf(o, data.sessions, now) }));
  const next = nextBlock(data, now);
  const gap = unprotectedWindow(data);
  const add = (time?: string) => nav.open({ type: 'planForm', time });
  const sorted = [...data.plans].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <>
      <div className="dialwrap">
        <DayDial occurrences={today} hours={byHour(data.events)} now={now} next={next} open={gap ? { from: gap.from, to: gap.to } : null} />
        <p className="dialwrap__caption">{longDate(now)}. {today.length ? `${plural(today.length, 'session')} set aside.` : 'Nothing planned yet.'}</p>
      </div>

      {gap && (
        <aside className="suggest">
          <p><strong>{gap.name} is when urges gather most.</strong><span>A planned session there can help. The dashed stretch on the dial is the gap.</span></p>
          <button type="button" className="btn btn--outline" onClick={() => add(gap.time)}>Plan for {gap.time}</button>
        </aside>
      )}

      <Section title="Your plans">
        {sorted.length === 0 && <p className="muted">A planned session is a promise to protect that time. Choose when, for how long, and what you’ll do if it pulls.</p>}
        <div className="stack">
          {sorted.map((b) => (
            <button key={b.id} type="button" className="planrow" style={{ '--c': KIND_COLOR[b.kind] } as React.CSSProperties} onClick={() => nav.open({ type: 'planForm', id: b.id })}>
              <i aria-hidden="true" />
              <span className="row__text">
                <strong>{b.kind}</strong>
                <small>{clock(new Date(2000, 0, 1, Number(b.time.slice(0, 2)), Number(b.time.slice(3))).getTime())} for {b.minutes} minutes, {daysLabel(b).toLowerCase() === 'every day' ? 'every day' : daysLabel(b)}</small>
                {b.strategy && <em>If it pulls: {b.strategy}</em>}
              </span>
            </button>
          ))}
        </div>
      </Section>
      <button type="button" className="btn btn--primary btn--block" onClick={() => add()}>Plan a session</button>
      <p className="note">Plans are small on purpose: five a day at most. They never nag, and a plan you skip simply fades from the day.</p>
    </>
  );
}
