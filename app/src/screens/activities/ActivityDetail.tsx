import { useState } from 'react';
import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { Confirm } from '../../components/Sheet';
import { EventRow, Figures, IconButton, Page, Section } from '../../components/ui';
import { plural } from '../../lib/time';
import { useNav } from '../../state/nav';
import { forActivity, lastDays, periods, topTriggers, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { readJourney } from '../../progress/journey';
import { Bars, Meter, Ranked } from '../insights/Charts';
import { JourneyCard } from '../insights/JourneyCard';

const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function ActivityDetail({ id }: { id: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const [confirming, setConfirming] = useState(false);
  const activity = data.activities.find((a) => a.id === id);
  if (!activity) return null;
  const events = forActivity(data.events, id);
  const t = totals(events);
  const triggers = topTriggers(events).slice(0, 4);

  return (
    <Page
      title={activity.name}
      action={<IconButton icon="edit" label="Edit activity" onClick={() => nav.open({ type: 'activityForm', id })} />}
      footer={activity.paused || activity.settledAt
        ? <button type="button" className="btn btn--primary btn--block" onClick={() => dispatch({ type: 'activity/save', activity: { ...activity, paused: false, settledAt: undefined } })}>{activity.settledAt ? 'Pick it up again' : 'Resume tracking'}</button>
        : <button type="button" className="btn btn--primary btn--block" onClick={() => { dispatch({ type: 'activity/select', id }); nav.go('today'); }}>Record this on Today</button>}
    >
      <div className="hero-disc"><Disc rings={ringsFrom(events.slice(-90))} core={0.2} lustre label={`${t.urges} urges as rings`} /></div>
      {activity.description && <p className="lede center">{activity.description}</p>}
      <Figures items={[[t.urges, 'Urges'], [t.resisted, 'Resisted'], [t.gaveIn, 'Gave in'], [t.rate === null ? '–' : `${t.rate}%`, 'Resisted rate']]} />
      {events.length > 0 && !activity.deleted && (
        <Section title="Where it stands">
          <JourneyCard compact activity={activity} journey={readJourney(data, activity)} onRest={() => { dispatch({ type: 'activity/save', activity: { ...activity, settledAt: Date.now() } }); nav.notify({ message: `${activity.name} is resting.` }); nav.close(); }} />
        </Section>
      )}
      {(activity.goal || activity.schedule) && (
        <Section title="Your intention">
          {activity.goal && <p className="quote">{activity.goal}</p>}
          {activity.schedule && <p className="muted">Watching {activity.schedule.days.map((on, i) => (on ? DAYS[i] : null)).filter(Boolean).join(' ')}, {activity.schedule.from} to {activity.schedule.to}</p>}
        </Section>
      )}
      {activity.reward && (
        <Section title="Reward you set">
          <p><strong>{activity.reward.title}</strong></p>
          <Meter value={t.resisted / activity.reward.at} label={t.resisted >= activity.reward.at ? 'Earned. Enjoy it.' : `${plural(activity.reward.at - t.resisted, 'more resisted urge')} to go`} />
        </Section>
      )}
      {events.length === 0 ? <p className="muted center">Records will build up here once you start.</p> : (
        <>
          <Section title="Last two weeks"><Bars days={lastDays(events, 14)} /></Section>
          <Section title="When it pulls"><Ranked items={periods(events).filter((p) => p.count).sort((a, b) => b.count - a.count).slice(0, 4)} unit="urge" /></Section>
          {triggers.length > 0 && <Section title="What sets it off"><Ranked items={triggers} unit="time" /></Section>}
          <Section title="Recent" aside={<button type="button" className="link" onClick={() => nav.open({ type: 'history', activityId: id })}>All</button>}>
            <div className="events">{events.slice(-3).reverse().map((e) => <EventRow key={e.id} event={e} name={activity.name} onClick={() => nav.open({ type: 'eventEdit', id: e.id })} />)}</div>
          </Section>
        </>
      )}
      <div className="split">
        {!activity.paused && !activity.settledAt && <button type="button" className="btn btn--quiet" onClick={() => { dispatch({ type: 'activity/save', activity: { ...activity, paused: true } }); nav.notify({ message: 'Paused. Its records stay.' }); }}>Pause tracking</button>}
        <button type="button" className="btn btn--text-danger" onClick={() => setConfirming(true)}>Delete activity</button>
      </div>
      {confirming && <Confirm title={`Delete ${activity.name}?`} body={`It leaves your list. Its ${plural(t.urges, 'record')} stay in your history and totals, because that effort happened.`} yes="Delete" onNo={() => setConfirming(false)} onYes={() => { dispatch({ type: 'activity/save', activity: { ...activity, deleted: true } }); nav.close(); nav.notify({ message: 'Activity deleted.', actionLabel: 'Undo', action: () => dispatch({ type: 'activity/save', activity }) }); }} />}
    </Page>
  );
}
