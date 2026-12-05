import { Floating, TabBar, ToastHost } from './components/Chrome';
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

function Shell() {
  const nav = useNav();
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
