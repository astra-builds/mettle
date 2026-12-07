import { useNav, type Layer, type Screen } from '../state/nav';
import { ActivityDetail } from './activities/ActivityDetail';
import { ActivityForm } from './activities/ActivityForm';
import { Celebrate } from './insights/Celebrate';
import { StageMoment } from './insights/StageMoment';
import { RewardForm } from './insights/RewardForm';
import { WeeklyReview } from './insights/WeeklyReview';
import { JournalEntryView } from './journal/JournalEntryView';
import { JournalForm } from './journal/JournalForm';
import { ActiveSession } from './sessions/ActiveSession';
import { PlanForm } from './sessions/PlanForm';
import { SessionStart } from './sessions/SessionStart';
import { SessionSummary } from './sessions/SessionSummary';
import { About } from './settings/About';
import { Sounds } from './settings/Sounds';
import { SoundSheet } from './sessions/SoundSheet';
import { DataPrivacy } from './settings/DataPrivacy';
import { QuickLog } from './settings/QuickLog';
import { Reminders } from './settings/Reminders';
import { Settings } from './settings/Settings';
import { Strategies } from './settings/Strategies';
import { EventEdit } from './today/EventEdit';
import { History } from './today/History';
import { RideOut } from './today/RideOut';
import { GaveInSheet, QuickRecordSheet } from './today/Sheets';

const SHEETS: Screen['type'][] = ['eventEdit', 'gaveIn', 'quickRecord', 'sessionStart', 'rewardForm', 'planForm', 'soundPicker'];
const IMMERSIVE: Screen['type'][] = ['session', 'rideOut', 'weeklyReview', 'celebrate', 'stageMoment'];

export const kindOf = (s: Screen) => (SHEETS.includes(s.type) ? 'sheet' : IMMERSIVE.includes(s.type) ? 'full' : 'push');

function View({ s }: { s: Screen }) {
  switch (s.type) {
    case 'activity': return <ActivityDetail id={s.id} />;
    case 'activityForm': return <ActivityForm id={s.id} />;
    case 'history': return <History activityId={s.activityId} />;
    case 'eventEdit': return <EventEdit id={s.id} />;
    case 'sessionStart': return <SessionStart kind={s.kind} planId={s.planId} />;
    case 'sounds': return <Sounds />;
    case 'soundPicker': return <SoundSheet />;
    case 'planForm': return <PlanForm id={s.id} time={s.time} />;
    case 'session': return <ActiveSession />;
    case 'sessionSummary': return <SessionSummary id={s.id} fresh={s.fresh} />;
    case 'rideOut': return <RideOut />;
    case 'gaveIn': return <GaveInSheet />;
    case 'quickRecord': return <QuickRecordSheet />;
    case 'journalForm': return <JournalForm id={s.id} prefill={s.prefill} />;
    case 'journalEntry': return <JournalEntryView id={s.id} />;
    case 'weeklyReview': return <WeeklyReview />;
    case 'rewardForm': return <RewardForm id={s.id} />;
    case 'settings': return <Settings />;
    case 'reminders': return <Reminders />;
    case 'strategies': return <Strategies />;
    case 'dataPrivacy': return <DataPrivacy />;
    case 'about': return <About />;
    case 'quickLog': return <QuickLog />;
    case 'celebrate': return <Celebrate ids={s.ids} />;
    case 'stageMoment': return <StageMoment entries={s.entries} />;
  }
}

/** Everything stacked above the tabs. Only the topmost layer is interactive. */
export function Layers() {
  const { layers } = useNav();
  const top = [...layers].reverse().find((l) => !l.leaving);
  return (
    <>
      {layers.map((l: Layer) => (
        <div key={l.key} className={`layer layer--${kindOf(l.screen)} layer--${l.screen.type}${l.leaving ? ' is-leaving' : ''}`} inert={l !== top}>
          <View s={l.screen} />
        </div>
      ))}
    </>
  );
}
