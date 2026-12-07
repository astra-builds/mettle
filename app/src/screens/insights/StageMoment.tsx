import { useEffect } from 'react';
import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { buzz, chime } from '../../lib/feedback';
import { describe, readJourney, STAGE_COPY } from '../../progress/journey';
import { useNav } from '../../state/nav';
import { useStore } from '../../state/store';
import type { JourneyStage } from '../../state/types';
import { focusJourney } from './Insights';
import { StageMark } from './StageMark';

const MEANING: Record<JourneyStage, string> = {
  forging: '',
  refinement: 'You haven’t stopped feeling the pull. You’ve learned how to meet it.',
  equilibrium: 'Resisting has become something you do almost without deciding.',
};

export function StageMoment({ entries }: { entries: { activityId: string; stage: JourneyStage }[] }) {
  const { data } = useStore();
  const nav = useNav();
  const [first, ...rest] = entries;
  const activity = data.activities.find((a) => a.id === first.activityId);

  useEffect(() => {
    // A single soft bell, not a fanfare: this is a reading of a long effort, not a prize.
    if (data.settings.sound) chime(1, true);
    if (data.settings.haptics) buzz([30, 120, 30]);
  }, []);

  if (!activity) return null;
  const journey = readJourney(data, activity);
  return (
    <div className="celebrate celebrate--stage" role="dialog" aria-modal="true" aria-label="A new stage">
      <div className="celebrate__body scroll">
        <div className={`celebrate__emblem celebrate__emblem--${first.stage}`}>
          <Disc rings={ringsFrom(journey.now.length ? journey.now : journey.then)} core={0.46} lustre />
          <span className="celebrate__mark"><StageMark stage={first.stage} size={56} /></span>
        </div>
        <h1>{STAGE_COPY[first.stage].name}</h1>
        <p>{describe(journey, activity.name)}</p>
        <p className="celebrate__also">{MEANING[first.stage]}</p>
        {rest.map((e) => <p key={e.activityId} className="celebrate__also">Also {STAGE_COPY[e.stage].name}: {data.activities.find((a) => a.id === e.activityId)?.name}</p>)}
      </div>
      <button type="button" className="btn btn--light btn--block" onClick={() => { nav.close(); focusJourney(); nav.go('insights'); }}>See where it stands</button>
      <button type="button" className="btn btn--ghost btn--block" autoFocus onClick={nav.close}>Carry on</button>
    </div>
  );
}
