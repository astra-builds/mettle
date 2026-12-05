import { useState } from 'react';
import { Confirm, Sheet } from '../../components/Sheet';
import { Chips, IntensityPicker, Segmented } from '../../components/ui';
import { HOUR, uid } from '../../lib/time';
import { useNav } from '../../state/nav';
import { TRIGGERS } from '../../state/defaults';
import { liveActivities } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { UrgeEvent } from '../../state/types';

const toInput = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function EventEdit({ id }: { id?: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const existing = data.events.find((e) => e.id === id);
  const [draft, setDraft] = useState<UrgeEvent>(() => existing ?? { id: uid(), activityId: data.selectedActivityId, at: Date.now() - HOUR, resisted: true, triggers: [], addedLater: true });
  const [when, setWhen] = useState(() => toInput(draft.at));
  const [confirming, setConfirming] = useState(false);
  const set = (patch: Partial<UrgeEvent>) => setDraft((d) => ({ ...d, ...patch }));
  const at = new Date(when).getTime();
  const error = !draft.activityId ? 'Choose an activity.' : Number.isNaN(at) ? 'Choose a time.' : at > Date.now() + 60_000 ? 'That time hasn’t happened yet.' : '';

  const save = () => {
    const event = { ...draft, at };
    dispatch(existing ? { type: 'event/update', id: event.id, patch: event } : { type: 'event/add', event });
    nav.close();
    nav.notify({ message: existing ? 'Changes saved.' : 'Added, and marked as recorded later.' });
  };

  return (
    <Sheet title={existing ? 'Correct this record' : 'Add one you missed'}>
      <Segmented label="Outcome" value={draft.resisted ? 'yes' : 'no'} onChange={(v) => set({ resisted: v === 'yes' })} options={[['yes', 'Resisted'], ['no', 'Gave in']]} />
      <p className="label">Activity</p>
      <Chips scroll label="Activity" options={liveActivities(data).map((a) => ({ value: a.id, label: a.name }))} selected={[draft.activityId]} onToggle={(activityId) => set({ activityId })} />
      <label className="field"><span>When it happened</span><input className="input" type="datetime-local" value={when} max={toInput(Date.now())} onChange={(e) => setWhen(e.target.value)} /></label>
      <p className="label">How strong was it?</p>
      <IntensityPicker value={draft.intensity} onChange={(intensity) => set({ intensity })} />
      <p className="label">What set it off?</p>
      <Chips label="Triggers" options={TRIGGERS.map((t) => ({ value: t, label: t }))} selected={draft.triggers} onToggle={(t) => set({ triggers: draft.triggers.includes(t) ? draft.triggers.filter((x) => x !== t) : [...draft.triggers, t] })} />
      <textarea className="input" rows={2} aria-label="Note" placeholder="Note (optional)" value={draft.note ?? ''} onChange={(e) => set({ note: e.target.value })} />
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="btn btn--primary btn--block" disabled={!!error} onClick={save}>{existing ? 'Save changes' : 'Add record'}</button>
      {existing && <button type="button" className="btn btn--text-danger btn--block" onClick={() => setConfirming(true)}>Delete record</button>}
      {confirming && <Confirm title="Delete this record?" body="Use this for mistakes. It will leave your totals." yes="Delete" onNo={() => setConfirming(false)} onYes={() => { dispatch({ type: 'event/delete', id: draft.id }); nav.close(); nav.notify({ message: 'Record deleted.' }); }} />}
    </Sheet>
  );
}
