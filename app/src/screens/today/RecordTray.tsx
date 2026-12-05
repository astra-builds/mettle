import { useEffect, useState } from 'react';
import { Chips, IntensityPicker } from '../../components/ui';
import { useNav } from '../../state/nav';
import { TRIGGERS } from '../../state/defaults';
import { activityName, today, totals } from '../../state/selectors';
import { useStore } from '../../state/store';

/** Optional detail, offered after the urge is already safely recorded. */
export function RecordTray({ compact }: { compact?: boolean }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const event = data.events.find((e) => e.id === nav.trayId);
  const [touched, setTouched] = useState(false);
  const [more, setMore] = useState(false);

  useEffect(() => { setTouched(false); setMore(false); }, [nav.trayId]);
  useEffect(() => {
    if (!nav.trayId || touched) return;
    const timer = window.setTimeout(() => nav.setTray(null), 7000);
    return () => window.clearTimeout(timer);
  }, [nav.trayId, touched, nav.setTray]);

  if (!event) return null;
  const update = (patch: Partial<typeof event>) => dispatch({ type: 'event/update', id: event.id, patch });
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const count = totals(today(data.events)).resisted;

  return (
    <aside className="tray" aria-label="Details for the urge you just recorded" onPointerDown={() => setTouched(true)} onFocus={() => setTouched(true)}>
      {!touched && <span className="tray__timer" key={event.id} />}
      <div className="tray__head">
        <div role="status">
          <h2>{event.resisted ? 'Ring added' : 'Noted honestly'}</h2>
          <p className="muted">{activityName(data, event.activityId)}. {event.resisted ? `${count} resisted today.` : 'Nothing you built is undone.'}</p>
        </div>
        <span className="tray__links">
          <button type="button" className="link" onClick={() => { dispatch({ type: 'event/delete', id: event.id }); nav.setTray(null); nav.notify({ message: 'Record removed.' }); }}>Undo</button>
          {compact && <button type="button" className="link" onClick={() => nav.setTray(null)}>Done</button>}
        </span>
      </div>
      <IntensityPicker value={event.intensity} onChange={(intensity) => update({ intensity })} />
      {more && (
        <div className="tray__more">
          {event.resisted && (
            <>
              <p className="label">What helped?</p>
              <Chips scroll label="What helped" options={data.strategies.map((s) => ({ value: s, label: s }))} selected={event.strategy ? [event.strategy] : []} onToggle={(s) => update({ strategy: event.strategy === s ? undefined : s })} />
            </>
          )}
          <p className="label">What set it off?</p>
          <Chips scroll label="What set it off" options={TRIGGERS.map((s) => ({ value: s, label: s }))} selected={event.triggers} onToggle={(v) => update({ triggers: flip(event.triggers, v) })} />
          <input className="input" aria-label="Note" placeholder="A few words, if you like" value={event.note ?? ''} onChange={(e) => update({ note: e.target.value })} />
        </div>
      )}
      {!compact && (
        <div className="tray__foot">
          <button type="button" className="btn btn--quiet" onClick={() => { setTouched(true); setMore(!more); }} aria-expanded={more}>{more ? 'Less' : 'Add detail'}</button>
          <button type="button" className="btn btn--primary" onClick={() => nav.setTray(null)}>Done</button>
        </div>
      )}
    </aside>
  );
}
