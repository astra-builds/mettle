import { useEffect, useMemo } from 'react';
import { Floating, TabBar, ToastHost } from './components/Chrome';
import { unseenStages } from './progress/journey';
import { activeSession } from './state/selectors';
import { useStore } from './state/store';
import { DeviceFrame } from './device/DeviceFrame';
import { Activities } from './screens/activities/Activities';
import { Insights } from './screens/insights/Insights';
import { Journal } from './screens/journal/Journal';
import { Layers } from './screens/Layers';
import { Onboarding } from './screens/onboarding/Onboarding';
import { Splash } from './screens/onboarding/Splash';
import { Sessions } from './screens/sessions/Sessions';
import { RecordTray } from './screens/today/RecordTray';
import { Today } from './screens/today/Today';
import type { Writer } from './data/writer';
import { useNav, type Tab } from './state/nav';

const VIEWS: Record<Tab, () => React.JSX.Element> = { today: Today, activities: Activities, sessions: Sessions, journal: Journal, insights: Insights };

/** A stage is acknowledged once, when nothing else is asking for attention. */
function useStageMoments() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const unseen = useMemo(() => unseenStages(data), [data]);
  const idle = nav.phase === 'app' && nav.layers.length === 0 && !nav.trayId && !activeSession(data);
  useEffect(() => {
    if (!idle || !unseen.length) return;
    const timer = window.setTimeout(() => {
      nav.open({ type: 'stageMoment', entries: unseen });
      unseen.forEach((u) => dispatch({ type: 'journey/seen', id: u.activityId, stage: u.stage }));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [idle, unseen, nav.open, dispatch]);
}

function Shell() {
  const nav = useNav();
  useStageMoments();
  if (nav.phase === 'splash') return <Splash />;
  if (nav.phase === 'onboarding') return <Onboarding />;
  const View = VIEWS[nav.tab];
  const covered = nav.layers.some((l) => !l.leaving);
  const top = [...nav.layers].reverse().find((l) => !l.leaving);
  const overTabs = !top;
  return (
    <>
      <div className="stage" inert={covered}>
        <main className="stage__view" key={nav.tab}><View /></main>
        {!nav.trayId && <Floating />}
        <TabBar />
      </div>
      <Layers />
      {nav.trayId && (overTabs || top.screen.type === 'session') && <div className={`tray-slot${overTabs ? '' : ' tray-slot--full'}`}><RecordTray compact={!overTabs} /></div>}
    </>
  );
}

export function App({ writer }: { writer: Writer }) {
  return (
    <DeviceFrame writer={writer}>
      <Shell />
      <ToastHost />
    </DeviceFrame>
  );
}
