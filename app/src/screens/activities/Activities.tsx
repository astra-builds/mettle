import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { Empty, IconButton, Section, TabHeader } from '../../components/ui';
import { useNav } from '../../state/nav';
import { forActivity, liveActivities, rollingWeek, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { Activity } from '../../state/types';

function Row({ activity }: { activity: Activity }) {
  const { data } = useStore();
  const { open } = useNav();
  const events = forActivity(data.events, activity.id);
  const w = totals(rollingWeek(events));
  return (
    <button type="button" className={`activity${activity.paused || activity.settledAt ? ' is-paused' : ''}`} onClick={() => open({ type: 'activity', id: activity.id })}>
      <span className="activity__disc"><Disc rings={ringsFrom(events.slice(-14))} core={0.14} /></span>
      <span className="row__text">
        <strong>{activity.name}</strong>
        <small>{activity.settledAt ? 'Resting. Its journey stays on record.' : activity.paused ? 'Paused' : w.urges ? `${w.resisted} of ${w.urges} resisted in 7 days` : 'Nothing recorded this week'}</small>
      </span>
      <span className="activity__total"><b>{totals(events).resisted}</b><small>in all</small></span>
    </button>
  );
}

export function Activities() {
  const { data } = useStore();
  const nav = useNav();
  const all = liveActivities(data);
  const active = all.filter((a) => !a.paused && !a.settledAt);
  const paused = all.filter((a) => a.paused && !a.settledAt);
  const resting = all.filter((a) => a.settledAt);
  const add = () => nav.open({ type: 'activityForm' });

  return (
    <div className="tab scroll">
      <TabHeader title="Activities" sub="What you’re holding steady against" action={<IconButton icon="plus" label="New activity" onClick={add} />} />
      {all.length === 0 && <Empty title="Name what pulls at you" body="Anything you want more say over: your phone, snacks, putting things off. You choose the words." action="New activity" onAction={add} />}
      <div className="stack">{active.map((a) => <Row key={a.id} activity={a} />)}</div>
      {paused.length > 0 && <Section title="Paused"><div className="stack">{paused.map((a) => <Row key={a.id} activity={a} />)}</div></Section>}
      {resting.length > 0 && <Section title="Resting"><div className="stack">{resting.map((a) => <Row key={a.id} activity={a} />)}</div></Section>}
      {all.length > 0 && <button type="button" className="btn btn--outline btn--block" onClick={add}>New activity</button>}
    </div>
  );
}
