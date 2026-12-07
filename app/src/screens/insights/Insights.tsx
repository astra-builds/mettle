import { useState } from 'react';
import { Empty, Segmented, TabHeader } from '../../components/ui';
import { useNav } from '../../state/nav';
import { MIN_FOR_PATTERNS } from '../../state/selectors';
import { useStore } from '../../state/store';
import { Journey } from './Journey';
import { Milestones } from './Milestones';
import { Patterns } from './Patterns';
import { WeekView } from './WeekView';

type View = 'week' | 'patterns' | 'journey' | 'milestones';
let lastView: View = 'week';

/** Opens Insights on the Journey view the next time it is shown. */
export const focusJourney = () => { lastView = 'journey'; };

export function Insights() {
  const { data } = useStore();
  const { go } = useNav();
  const [view, setView] = useState<View>(lastView);
  lastView = view;

  const count = data.events.length;
  const waiting = count < MIN_FOR_PATTERNS && (view === 'week' || view === 'patterns');

  return (
    <div className="tab scroll">
      <TabHeader title="Insights" sub="Plain counts from your own record" />
      <Segmented label="View" value={view} onChange={setView} options={[['week', 'Week'], ['patterns', 'Patterns'], ['journey', 'Journey'], ['milestones', 'Milestones']]} />
      {waiting ? <Empty title="Not enough to read yet" body={`Patterns appear after ${MIN_FOR_PATTERNS} records. You have ${count}. There’s no rush, and no need to invent any.`} action="Go to Today" onAction={() => go('today')} />
          : view === 'week' ? <WeekView /> : view === 'patterns' ? <Patterns /> : view === 'journey' ? <Journey /> : <Milestones />}
    </div>
  );
}
