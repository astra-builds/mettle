import { Empty } from '../../components/ui';
import { readAll } from '../../progress/journey';
import { useNav } from '../../state/nav';
import { useStore } from '../../state/store';
import { JourneyCard } from './JourneyCard';

/** Where each habit stands. Quiet by design: no scores, no ranking between habits. */
export function Journey() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const journeys = readAll(data);
  const active = journeys.filter((j) => !data.activities.find((a) => a.id === j.activityId)?.settledAt);
  const resting = journeys.filter((j) => data.activities.find((a) => a.id === j.activityId)?.settledAt);
  const activityOf = (id: string) => data.activities.find((a) => a.id === id)!;

  const rest = (id: string) => {
    const activity = activityOf(id);
    dispatch({ type: 'activity/save', activity: { ...activity, settledAt: Date.now() } });
    nav.notify({ message: `${activity.name} is resting.`, actionLabel: 'Undo', action: () => dispatch({ type: 'activity/save', activity }) });
  };

  if (!journeys.length) return <Empty title="Nothing to follow yet" body="Add something you’re holding steady against. Its journey starts with your first two weeks." action="New activity" onAction={() => nav.open({ type: 'activityForm' })} />;

  return (
    <>
      <p className="lede">Each habit, read against your own starting point. It’s a reading, not a score, and it never goes backwards on your record.</p>
      {active.map((j) => <JourneyCard key={j.activityId} activity={activityOf(j.activityId)} journey={j} onRest={() => rest(j.activityId)} />)}
      {resting.length > 0 && (
        <section className="section">
          <div className="section__head"><h2>Resting</h2></div>
          {resting.map((j) => <JourneyCard key={j.activityId} activity={activityOf(j.activityId)} journey={j} />)}
        </section>
      )}
      <p className="note">Stages need weeks of evidence. A first reading takes about a month, and a high count early on just means you’re noticing.</p>
    </>
  );
}
