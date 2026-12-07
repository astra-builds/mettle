import { useRef, useState } from 'react';
import { Icon } from '../../components/Icons';
import { Confirm } from '../../components/Sheet';
import { IconButton } from '../../components/ui';
import { buzz } from '../../lib/feedback';
import { stopwatch } from '../../lib/time';
import { useNav } from '../../state/nav';
import { activeSession, activityName, earnedBySession, sessionEvents, sessionMs, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { useRecord } from '../../state/useRecord';
import { PocketMode } from './PocketMode';
import { Dial } from './Timeline';
import { useNow } from './useNow';

export function ActiveSession() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const record = useRecord();
  const now = useNow(500);
  const [pocket, setPocket] = useState(false);
  const [ending, setEnding] = useState(false);
  const found = activeSession(data);
  const last = useRef(found);
  if (found) last.current = found;
  const s = last.current;
  if (!s) return <div className="session" />;

  const events = sessionEvents(data, s.id);
  const t = totals(events);
  const ms = sessionMs(s, now);
  const left = s.plannedMin ? s.plannedMin * 60_000 - ms : null;
  const paused = !!s.pausedAt;

  const end = () => {
    const waiting = earnedBySession(data, s.id);
    dispatch({ type: 'session/end' });
    buzz([30, 60, 30]);
    nav.swap({ type: 'sessionSummary', id: s.id, fresh: true });
    if (waiting.length) window.setTimeout(() => nav.open({ type: 'celebrate', ids: waiting }), 900);
  };
  const hit = (resisted: boolean) => record(resisted, { sessionId: s.id });

  return (
    <div className="session">
      <header className="bar">
        <IconButton icon="back" label="Keep session running and go back" onClick={nav.close} />
        <h1 className="bar__title">{s.kind}</h1>
        <span className="bar__action"><button type="button" className="link" onClick={() => (ms < 60_000 && !events.length ? setEnding(true) : end())}>End</button></span>
      </header>
      <p className="muted center">{activityName(data, s.activityId)}</p>
      <Dial session={s} events={events} now={now}>
        <b role="timer">{stopwatch(ms)}</b>
        <span>{paused ? 'Paused' : left === null ? 'Open session' : left > 0 ? `${Math.ceil(left / 60_000)} min remaining` : 'Planned time reached'}</span>
      </Dial>
      <p className="tally" aria-live="polite">
        <span><b>{t.urges}</b> {t.urges === 1 ? 'urge' : 'urges'}</span>
        <span><b>{t.resisted}</b> resisted</span>
        <span><b>{t.gaveIn}</b> gave in</span>
      </p>
      <div className="session__actions">
        <button type="button" className="strike" disabled={paused} onClick={() => hit(true)}>I resisted one</button>
        <button type="button" className="btn btn--quiet btn--block" disabled={paused} onClick={() => hit(false)}>I gave in</button>
        <div className="session__tools">
          <button type="button" onClick={() => dispatch({ type: 'session/toggle' })}><Icon name={paused ? 'play' : 'pause'} />{paused ? 'Resume' : 'Pause'}</button>
          <button type="button" disabled={paused} onClick={() => { setPocket(true); nav.setTray(null); }}><Icon name="moon" />Pocket mode</button>
          <button type="button" onClick={() => nav.open({ type: 'soundPicker' })}><Icon name="sound" />{data.settings.soundByKind[s.kind] ? 'Sound on' : 'Sound'}</button>
          <button type="button" onClick={() => nav.open({ type: 'rideOut' })}><Icon name="wave" />Ride one out</button>
        </div>
      </div>
      {pocket && <PocketMode count={t.resisted} onTap={() => record(true, { sessionId: s.id }, { tray: false })} onWake={() => setPocket(false)} />}
      {ending && <Confirm title="End this session?" body="It has only just begun. Ending it saves it to your history." yes="End session" onNo={() => setEnding(false)} onYes={end} />}
    </div>
  );
}
