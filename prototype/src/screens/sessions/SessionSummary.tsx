import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { EventRow, Figures, Page, Section } from '../../components/ui';
import { clock, duration, plural, relativeDay } from '../../lib/time';
import { useNav } from '../../state/nav';
import { activityName, sessionEvents, sessionMs, topStrategies, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { Timeline } from './Timeline';

export function SessionSummary({ id, fresh }: { id: string; fresh?: boolean }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const s = data.sessions.find((x) => x.id === id);
  if (!s) return null;
  const events = sessionEvents(data, id);
  const t = totals(events);
  const length = duration(sessionMs(s));
  const headline = !t.urges ? 'A quiet stretch.' : !t.gaveIn ? (t.urges === 1 ? 'It came, and passed.' : `All ${t.urges} passed.`) : !t.resisted ? 'A hard one, honestly kept.' : `${t.resisted} of ${t.urges} passed.`;
  const help = topStrategies(events)[0];

  return (
    <Page
      title={fresh ? 'Session complete' : s.kind}
      footer={<div className="split"><button type="button" className="btn btn--quiet" onClick={() => nav.open({ type: 'journalForm', prefill: `${s.kind}, ${length}` })}>Write about it</button><button type="button" className="btn btn--primary" onClick={nav.close}>Done</button></div>}
    >
      <div className="hero-disc hero-disc--small"><Disc rings={ringsFrom(events)} core={0.46} lustre /><span className="hero-disc__num">{t.resisted}</span></div>
      <h2 className="headline center">{headline}</h2>
      <p className="muted center">{length} of {s.kind.toLowerCase()}, {relativeDay(s.startedAt).replace('Today', 'today').replace('Yesterday', 'yesterday')} at {clock(s.startedAt)}</p>
      <Timeline session={s} events={events} />
      <Figures items={[[t.urges, 'Urges'], [t.resisted, 'Resisted'], [t.gaveIn, 'Gave in'], [t.rate === null ? '–' : `${t.rate}%`, 'Resisted rate']]} />
      {help && <p className="quote">{help.name} helped {plural(help.count, 'time')}.</p>}
      <label className="field"><span>Your notes</span><textarea className="input" rows={3} value={s.note ?? ''} placeholder="What made this one easier or harder?" onChange={(e) => dispatch({ type: 'session/note', id, note: e.target.value })} /></label>
      {events.length > 0 && <Section title="As it happened"><div className="events">{events.map((e) => <EventRow key={e.id} event={e} name={activityName(data, e.activityId)} onClick={() => nav.open({ type: 'eventEdit', id: e.id })} />)}</div></Section>}
    </Page>
  );
}
