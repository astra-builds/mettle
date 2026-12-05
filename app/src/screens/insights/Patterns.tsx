import { Section } from '../../components/ui';
import { activityName, byHour, insights, ranked, topStrategies, topTriggers } from '../../state/selectors';
import { useStore } from '../../state/store';
import { HourDial, Ranked } from './Charts';

export function Patterns() {
  const { data } = useStore();
  return (
    <>
      <Section title="What your record shows">
        <ol className="findings">
          {insights(data).map((i) => <li key={i.title}><strong>{i.title}</strong><p>{i.body}</p></li>)}
        </ol>
      </Section>
      <Section title="When urges arrive"><HourDial hours={byHour(data.events)} /></Section>
      <Section title="Most often resisted"><Ranked unit="time" items={ranked(data.events.filter((e) => e.resisted).map((e) => activityName(data, e.activityId))).slice(0, 5)} /></Section>
      <Section title="Hardest to hold"><Ranked unit="slip" items={ranked(data.events.filter((e) => !e.resisted).map((e) => activityName(data, e.activityId))).slice(0, 4)} /></Section>
      <Section title="Common triggers"><Ranked unit="urge" items={topTriggers(data.events).slice(0, 6)} /></Section>
      <Section title="What helped"><Ranked unit="time" items={topStrategies(data.events).slice(0, 5)} /></Section>
    </>
  );
}
