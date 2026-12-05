import { useState } from 'react';
import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { Icon } from '../../components/Icons';
import { clock, longDate, stopwatch } from '../../lib/time';
import { useNav } from '../../state/nav';
import { activeSession, activityName, sessionMs, today, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { useRecord } from '../../state/useRecord';
import { useNow } from '../sessions/useNow';

/** A mock Android home screen: the widget and notification record without ever opening the app. */
export function PhoneHome() {
  const { data } = useStore();
  const nav = useNav();
  const record = useRecord();
  const now = useNow();
  const [said, setSaid] = useState('');
  const events = today(data.events);
  const count = totals(events).resisted;
  const session = activeSession(data);
  const name = data.selectedActivityId ? activityName(data, data.selectedActivityId) : 'No activity yet';

  const tap = (resisted: boolean) => {
    if (record(resisted, {}, { tray: false })) setSaid(resisted ? 'Recorded. Screen off whenever you like.' : 'Noted honestly.');
  };

  return (
    <div className="phonehome">
      <div className="phonehome__clock"><b>{clock(now)}</b><span>{longDate(now)}</span></div>
      <section className="notif" aria-label="Mettle notification">
        <header><i /><span>Mettle</span><span>{session ? `${session.kind}, ${stopwatch(sessionMs(session, now))}` : 'Quick record'}</span></header>
        <p>{count} resisted today. Watching {name.toLowerCase()}.</p>
        <div><button type="button" onClick={() => tap(true)}>Resisted</button><button type="button" onClick={() => tap(false)}>Gave in</button></div>
      </section>
      <section className="widget" aria-label="Mettle home screen widget">
        <span className="widget__disc"><Disc rings={ringsFrom(events)} core={0.46} /><b>{count}</b></span>
        <span className="row__text"><strong>{name}</strong><small>resisted today</small></span>
        <button type="button" aria-label="Record one resisted urge" onClick={() => tap(true)}><Icon name="plus" size={28} /></button>
      </section>
      <p className="phonehome__said" role="status">{said || 'Try the widget or the notification.'}</p>
      <div className="phonehome__dock">
        {['Phone', 'Messages', 'Camera'].map((a) => <span key={a} aria-hidden="true"><i />{a}</span>)}
        <button type="button" onClick={nav.close}><i className="is-mettle" />Mettle</button>
      </div>
    </div>
  );
}
