import { useEffect, useState } from 'react';
import { Empty, Segmented, Skeleton, TabHeader } from '../../components/ui';
import { useNav } from '../../state/nav';
import { MIN_FOR_PATTERNS } from '../../state/selectors';
import { useStore } from '../../state/store';
import { Milestones } from './Milestones';
import { Patterns } from './Patterns';
import { WeekView } from './WeekView';

type View = 'week' | 'patterns' | 'milestones';
let read = false;
let lastView: View = 'week';

export function Insights() {
  const { data } = useStore();
  const { go } = useNav();
  const [view, setView] = useState<View>(lastView);
  const [loading, setLoading] = useState(!read);
  lastView = view;

  useEffect(() => {
    const timer = window.setTimeout(() => { read = true; setLoading(false); }, 850);
    return () => window.clearTimeout(timer);
  }, []);

  const count = data.events.length;
  const waiting = count < MIN_FOR_PATTERNS && view !== 'milestones';

  return (
    <div className="tab scroll">
      <TabHeader title="Insights" sub="Plain counts from your own record" />
      <Segmented label="View" value={view} onChange={setView} options={[['week', 'Week'], ['patterns', 'Patterns'], ['milestones', 'Milestones']]} />
      {loading ? <Skeleton label="Reading your record" rows={4} />
        : waiting ? <Empty title="Not enough to read yet" body={`Patterns appear after ${MIN_FOR_PATTERNS} records. You have ${count}. There’s no rush, and no need to invent any.`} action="Go to Today" onAction={() => go('today')} />
          : view === 'week' ? <WeekView /> : view === 'patterns' ? <Patterns /> : <Milestones />}
    </div>
  );
}
