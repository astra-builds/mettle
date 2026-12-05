import { Figures, Section } from '../../components/ui';
import { Icon } from '../../components/Icons';
import { addDays, plural, startOfDay } from '../../lib/time';
import { useNav } from '../../state/nav';
import { lastDays, onDay, rollingWeek, totals, trackedDays, between } from '../../state/selectors';
import { useStore } from '../../state/store';
import { Bars } from './Charts';

function Consistency() {
  const { data } = useStore();
  const end = startOfDay(Date.now());
  const days = Array.from({ length: 42 }, (_, i) => addDays(end, i - 41));
  const counts = days.map((d) => onDay(data.events, d).length);
  const shown = counts.filter(Boolean).length;
  return (
    <Section title="Showing up">
      <div className="months" role="img" aria-label={`You recorded something on ${shown} of the last 42 days`}>
        {counts.map((n, i) => <i key={days[i]} style={{ '--s': n ? Math.min(1, 0.42 + n * 0.12) : 0 } as React.CSSProperties} />)}
      </div>
      <p>Something recorded on <b>{shown}</b> of the last 42 days{trackedDays(data.events) > shown ? `, ${trackedDays(data.events)} in all` : ''}. Gaps don’t reset anything.</p>
    </Section>
  );
}

export function WeekView() {
  const { data } = useStore();
  const nav = useNav();
  const events = rollingWeek(data.events);
  const now = totals(events);
  const before = totals(rollingWeek(data.events, 1));
  const delta = (a: number, b: number) => (a === b ? 'Same as before' : `${Math.abs(a - b)} ${a > b ? 'more' : 'fewer'}`);
  const to = addDays(startOfDay(Date.now()), 1);
  const sessions = data.sessions.filter((s) => s.endedAt && s.startedAt >= addDays(to, -7) && s.startedAt < to);

  return (
    <>
      <button type="button" className="review-invite" onClick={() => nav.open({ type: 'weeklyReview' })}>
        <span className="row__text"><strong>Your weekly review is ready</strong><small>Four short pages, about two minutes</small></span>
        <Icon name="next" />
      </button>
      <Section title="Last seven days">
        <Figures items={[[now.urges, 'Urges'], [now.resisted, 'Resisted'], [now.gaveIn, 'Gave in'], [now.rate === null ? '–' : `${now.rate}%`, 'Resisted rate']]} />
        <Bars days={lastDays(data.events, 7)} />
      </Section>
      <Section title="Against the seven before">
        <ul className="compare">
          <li><span>Urges noticed</span><strong>{delta(now.urges, before.urges)}</strong></li>
          <li><span>Resisted</span><strong>{delta(now.resisted, before.resisted)}</strong></li>
          <li><span>Gave in</span><strong>{delta(now.gaveIn, before.gaveIn)}</strong></li>
          <li><span>Sessions finished</span><strong>{plural(sessions.length, 'session')}</strong></li>
          <li><span>Days with a record</span><strong>{new Set(between(data.events, addDays(to, -7), to).map((e) => startOfDay(e.at))).size} of 7</strong></li>
        </ul>
        <p className="note">No single number measures self-control. Fewer urges can mean progress, or just a week with less to resist.</p>
      </Section>
      <Consistency />
    </>
  );
}
