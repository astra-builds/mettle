import { useState } from 'react';
import { Confirm, Sheet } from '../../components/Sheet';
import { Chips, Segmented, Toggle } from '../../components/ui';
import { addDays, startOfDay, uid } from '../../lib/time';
import { crowded, LENGTHS } from '../../plan/plan';
import { useNotificationSetting } from '../../platform/useNotificationSetting';
import { useNav } from '../../state/nav';
import { trackable } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { PlannedBlock, SessionKind } from '../../state/types';
import { KINDS } from './Sessions';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const toInput = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export function PlanForm({ id, time }: { id?: string; time?: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const { request } = useNotificationSetting();
  const existing = data.plans.find((p) => p.id === id);
  const activities = trackable(data);
  const [plan, setPlan] = useState<PlannedBlock>(() => existing ?? {
    id: uid(), kind: 'Studying', activityId: data.selectedActivityId || activities[0]?.id || '', time: time ?? '19:00', minutes: 45,
    days: [true, true, true, true, true, false, false], nudge: false,
  });
  const [mode, setMode] = useState<'week' | 'once'>(existing?.onDate !== undefined ? 'once' : 'week');
  const [date, setDate] = useState(toInput(existing?.onDate ?? addDays(startOfDay(Date.now()), 1)));
  const [confirming, setConfirming] = useState(false);
  const set = (patch: Partial<PlannedBlock>) => setPlan((p) => ({ ...p, ...patch }));

  const candidate: PlannedBlock = mode === 'once'
    ? { ...plan, days: Array(7).fill(false), onDate: new Date(`${date}T00:00`).getTime() }
    : { ...plan, onDate: undefined };
  const problem = !plan.time ? 'Choose a time.'
    : mode === 'week' && !plan.days.some(Boolean) ? 'Choose at least one day.'
      : mode === 'once' && (!date || Number.isNaN(candidate.onDate)) ? 'Choose a day.'
        : mode === 'once' && candidate.onDate! < startOfDay(Date.now()) ? 'That day has passed.'
          : crowded(data.plans, candidate);

  const save = () => {
    dispatch({ type: 'plan/save', plan: { ...candidate, strategy: plan.strategy || undefined } });
    if (plan.nudge) void request(true);
    nav.close();
    nav.notify({ message: existing ? 'Plan saved.' : 'Planned. It will be there when it’s time.' });
  };

  return (
    <Sheet title={existing ? 'Your plan' : 'Plan a session'}>
      <Chips label="Kind of session" options={KINDS.map((k) => ({ value: k.kind, label: k.kind }))} selected={[plan.kind]} onToggle={(kind: SessionKind) => set({ kind })} />
      <div className="split">
        <label className="field"><span>Starts at</span><input type="time" className="input" value={plan.time} onChange={(e) => set({ time: e.target.value })} /></label>
        <label className="field"><span>How long</span>
          <select className="input" value={plan.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })}>
            {LENGTHS.map((m) => <option key={m} value={m}>{m} minutes</option>)}
          </select>
        </label>
      </div>
      <Segmented label="How often" value={mode} onChange={setMode} options={[['week', 'Every week'], ['once', 'Just once']]} />
      {mode === 'week' ? (
        <div className="weekdays" role="group" aria-label="Days">
          {DAYS.map((d, i) => <button key={d} type="button" aria-label={d} aria-pressed={plan.days[i]} onClick={() => set({ days: plan.days.map((v, j) => (j === i ? !v : v)) })}>{d.slice(0, 2)}</button>)}
        </div>
      ) : (
        <label className="field"><span>On</span><input type="date" className="input" min={toInput(Date.now())} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      )}
      {activities.length > 0 && (
        <>
          <p className="label">What are you likely to reach for?</p>
          <Chips scroll label="Activity" options={activities.map((a) => ({ value: a.id, label: a.name }))} selected={[plan.activityId]} onToggle={(activityId) => set({ activityId })} />
        </>
      )}
      {data.strategies.length > 0 && (
        <>
          <p className="label">If it pulls, I will…</p>
          <Chips scroll label="Strategy" options={data.strategies.map((s) => ({ value: s, label: s }))} selected={plan.strategy ? [plan.strategy] : []} onToggle={(s) => set({ strategy: plan.strategy === s ? undefined : s })} />
        </>
      )}
      <div className="group"><Toggle label="A nudge when it’s time" hint="One quiet notification, never more" checked={plan.nudge} onChange={(nudge) => set({ nudge })} /></div>
      {problem && <p className="error" role="alert">{problem}</p>}
      <button type="button" className="btn btn--primary btn--block" disabled={!!problem} onClick={save}>{existing ? 'Save plan' : 'Add to my plans'}</button>
      {existing && <button type="button" className="btn btn--text-danger btn--block" onClick={() => setConfirming(true)}>Remove this plan</button>}
      {confirming && <Confirm title="Remove this plan?" body="Sessions you’ve already done stay in your history." yes="Remove" onNo={() => setConfirming(false)} onYes={() => { dispatch({ type: 'plan/delete', id: plan.id }); nav.close(); nav.notify({ message: 'Plan removed.' }); }} />}
    </Sheet>
  );
}
