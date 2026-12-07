import { addDays, startOfDay } from '../../lib/time';
import { needsYesterdayAnswer } from '../../progress/journey';
import { trackable } from '../../state/selectors';
import { useStore } from '../../state/store';

/**
 * A silent day is ambiguous: no urges, or no recording? One honest tap settles it, which is what lets
 * a quiet stretch count as progress instead of looking like someone stopped.
 */
export function Yesterday() {
  const { data, dispatch } = useStore();
  const yesterday = addDays(startOfDay(Date.now()), -1);
  if (!needsYesterdayAnswer(data) || !trackable(data).length) return null;
  const answer = (kind: 'quiet' | 'unrecorded') => dispatch({ type: 'checkin/set', checkin: { day: yesterday, kind } });

  return (
    <section className="ask" aria-label="Yesterday">
      <p><strong>Was yesterday quiet?</strong><span>No urges, or none you caught. Either answer is fine, and it keeps your picture honest.</span></p>
      <div>
        <button type="button" className="btn btn--primary" onClick={() => answer('quiet')}>It was quiet</button>
        <button type="button" className="btn btn--quiet" onClick={() => answer('unrecorded')}>I didn’t record</button>
      </div>
    </section>
  );
}
