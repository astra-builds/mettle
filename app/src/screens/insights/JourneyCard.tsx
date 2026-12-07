import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { Meter } from './Charts';
import { StageMark } from './StageMark';
import { shortDate } from '../../lib/time';
import { about, describe, evidence, RULES, rank, STAGE_COPY, STAGE_ORDER, type Journey } from '../../progress/journey';
import type { Activity } from '../../state/types';

/** The three stages as a path: reached ones lit, the current one marked, none of them a grade. */
export function StageTrack({ journey }: { journey: Journey }) {
  return (
    <ol className="track" aria-label={`Stage: ${STAGE_COPY[journey.stage].name}`}>
      {STAGE_ORDER.map((stage) => {
        const reached = rank(stage) <= rank(journey.stage);
        const when = journey.reached[stage];
        return (
          <li key={stage} className={`track__step track__step--${stage}${reached ? ' is-reached' : ''}${stage === journey.stage ? ' is-current' : ''}`} aria-current={stage === journey.stage ? 'step' : undefined}>
            <StageMark stage={stage} size={24} />
            <strong>{STAGE_COPY[stage].name}</strong>
            <small>{when ? shortDate(when) : reached ? 'Where it began' : 'Ahead'}</small>
          </li>
        );
      })}
    </ol>
  );
}

/** The first fortnight beside the latest one: what it looked like, and what it looks like now. */
export function ThenNow({ journey }: { journey: Journey }) {
  if (!journey.baseline) return null;
  return (
    <div className="thennow">
      <figure>
        <Disc rings={ringsFrom(journey.then)} core={0.16} label={`The first two weeks: ${journey.then.length} urges`} />
        <figcaption><strong>The start</strong><span>{about(journey.baseline.mean)}</span></figcaption>
      </figure>
      <span className="thennow__line" aria-hidden="true" />
      <figure>
        <Disc rings={ringsFrom(journey.now)} core={0.16} label={`The last two weeks: ${journey.now.length} urges`} />
        <figcaption><strong>Lately</strong><span>{about(journey.recent.mean)}</span></figcaption>
      </figure>
    </div>
  );
}

const DRIFT = {
  steady: '',
  drifting: 'A busier stretch lately is normal. Where you’ve reached stays on your record.',
  unclear: 'Too few days recorded lately to read this clearly.',
};

interface Props { activity: Activity; journey: Journey; onRest?: () => void; compact?: boolean }

export function JourneyCard({ activity, journey, onRest, compact }: Props) {
  const lines = evidence(journey);
  return (
    <article className={`journey journey--${journey.stage}${compact ? ' journey--compact' : ''}`}>
      <header>
        <StageMark stage={journey.stage} size={34} />
        <div>
          {!compact && <h3>{activity.name}</h3>}
          <p className="journey__stage"><strong>{STAGE_COPY[journey.stage].name}</strong>{STAGE_COPY[journey.stage].line}</p>
        </div>
      </header>
      <p className="journey__line">{describe(journey, activity.name)}</p>
      {journey.drift && DRIFT[journey.drift] && <p className="note">{DRIFT[journey.drift]}</p>}
      {journey.baselineDays < RULES.baselineDays && journey.baselineDays > 0 && <Meter value={journey.baselineDays / RULES.baselineDays} label={`Setting your starting point: ${journey.baselineDays} of ${RULES.baselineDays} days`} />}
      <ThenNow journey={journey} />
      <StageTrack journey={journey} />
      {lines.length > 0 && <ul className="journey__evidence">{lines.map((l) => <li key={l}>{l}</li>)}</ul>}
      {journey.canRest && onRest && (
        <div className="journey__rest">
          <p>This has been quiet for weeks. You can let it rest: it leaves your daily list, and everything you built stays.</p>
          <button type="button" className="btn btn--outline" onClick={onRest}>Let it rest</button>
        </div>
      )}
    </article>
  );
}
