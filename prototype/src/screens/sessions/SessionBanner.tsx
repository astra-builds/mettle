import { stopwatch } from '../../lib/time';
import { useNav } from '../../state/nav';
import { activeSession, sessionEvents, sessionMs, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { useNow } from './useNow';

export function SessionBanner({ compact }: { compact?: boolean }) {
  const { data } = useStore();
  const { open } = useNav();
  useNow();
  const s = activeSession(data);
  if (!s) return null;
  const t = totals(sessionEvents(data, s.id));
  return (
    <button type="button" className={`live${compact ? ' live--compact' : ''}`} onClick={() => open({ type: 'session' })}>
      <span className={`live__pulse${s.pausedAt ? ' is-paused' : ''}`} />
      <span className="row__text">
        <strong>{s.kind}{s.pausedAt ? ' (paused)' : ''}</strong>
        <small>{t.resisted} resisted, {t.gaveIn} gave in</small>
      </span>
      <span className="live__time">{stopwatch(sessionMs(s))}</span>
    </button>
  );
}
