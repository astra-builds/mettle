import { useState } from 'react';
import { Sheet } from '../../components/Sheet';
import { Chips } from '../../components/ui';
import { useNav } from '../../state/nav';
import { TRIGGERS } from '../../state/defaults';
import { liveActivities, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { useRecord } from '../../state/useRecord';

export function GaveInSheet() {
  const { data } = useStore();
  const nav = useNav();
  const record = useRecord();
  const [activityId, setActivity] = useState(data.selectedActivityId);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const kept = totals(data.events).resisted;

  const save = () => {
    if (!record(false, { activityId, triggers, note: note.trim() || undefined }, { tray: false })) return;
    nav.close();
    nav.notify({ message: kept ? `Recorded. Your ${kept} resisted urges are still yours.` : 'Recorded. Noticing it counts for something.' });
  };

  return (
    <Sheet title="You gave in this time">
      <p className="lede">That happens. Writing it down is its own kind of effort.</p>
      <p className="label">Which one?</p>
      <Chips scroll label="Activity" options={liveActivities(data).map((a) => ({ value: a.id, label: a.name }))} selected={[activityId]} onToggle={setActivity} />
      <p className="label">What was going on?</p>
      <Chips label="Triggers" options={TRIGGERS.map((t) => ({ value: t, label: t }))} selected={triggers} onToggle={(t) => setTriggers((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))} />
      <textarea className="input" rows={2} aria-label="Note" placeholder="Anything worth remembering (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <button type="button" className="btn btn--primary btn--block" onClick={save}>Record it</button>
    </Sheet>
  );
}

export function QuickRecordSheet() {
  const { data } = useStore();
  const nav = useNav();
  const record = useRecord();
  const list = liveActivities(data).filter((a) => !a.paused);
  const pick = (activityId: string) => {
    nav.close();
    window.setTimeout(() => record(true, { activityId }), 330);
  };
  return (
    <Sheet title="What did you let pass?">
      {list.length === 0 && <p className="lede">Add an activity first, then it will be one tap from here.</p>}
      <div className="quick">
        {list.map((a) => <button key={a.id} type="button" onClick={() => pick(a.id)}>{a.name}</button>)}
      </div>
      <button type="button" className="link" onClick={() => nav.swap({ type: 'activityForm' })}>New activity</button>
    </Sheet>
  );
}
