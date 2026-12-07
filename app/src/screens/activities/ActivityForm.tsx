import { useState } from 'react';
import { Chips, Page, Toggle } from '../../components/ui';
import { uid } from '../../lib/time';
import { useNav } from '../../state/nav';
import { ACTIVITY_PRESETS } from '../../state/defaults';
import { liveActivities } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { Activity, Category } from '../../state/types';

const CATEGORIES: Category[] = ['Digital', 'Study', 'Work', 'Health', 'Money', 'Other'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function ActivityForm({ id }: { id?: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const existing = data.activities.find((a) => a.id === id);
  const [a, setA] = useState<Activity>(() => existing ?? { id: uid(), name: '', description: '', category: 'Digital', goal: '', paused: false });
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<Activity>) => setA((x) => ({ ...x, ...patch }));
  const missing = !a.name.trim();
  const ideas = existing ? [] : ACTIVITY_PRESETS.filter((p) => !liveActivities(data).some((x) => x.name === p.name));

  const save = () => {
    if (missing) { setTried(true); return; }
    dispatch({ type: 'activity/save', activity: { ...a, name: a.name.trim(), reward: a.reward?.title.trim() ? a.reward : undefined } });
    if (!existing) dispatch({ type: 'activity/select', id: a.id });
    nav.close();
    nav.notify({ message: existing ? 'Changes saved.' : `${a.name.trim()} added.` });
  };

  return (
    <Page title={existing ? 'Edit activity' : 'New activity'} footer={<button type="button" className="btn btn--primary btn--block" onClick={save}>{existing ? 'Save changes' : 'Add activity'}</button>}>
      <label className="field"><span>Name</span><input className="input" value={a.name} placeholder="e.g. Checking the news" aria-invalid={tried && missing} onChange={(e) => set({ name: e.target.value })} /></label>
      {tried && missing && <p className="error" role="alert">Give it a name so you can find it at a glance.</p>}
      {ideas.length > 0 && <Chips scroll label="Ideas" options={ideas.map((p) => ({ value: p.id, label: p.name }))} selected={[]} onToggle={(pid) => { const p = ideas.find((x) => x.id === pid)!; set({ name: p.name, description: p.description, category: p.category, goal: p.goal }); }} />}
      <label className="field"><span>Description</span><textarea className="input" rows={2} value={a.description} placeholder="What it looks like when it happens" onChange={(e) => set({ description: e.target.value })} /></label>
      <p className="label">Category</p>
      <Chips label="Category" options={CATEGORIES.map((c) => ({ value: c, label: c }))} selected={[a.category]} onToggle={(category) => set({ category })} />
      <label className="field"><span>Your goal, in your words</span><input className="input" value={a.goal} placeholder="e.g. Only after lunch" onChange={(e) => set({ goal: e.target.value })} /></label>
      <label className="field">
        <span>What would feel natural?</span>
        <input className="input" inputMode="decimal" value={a.naturalPerDay ?? ''} placeholder="Urges a day, e.g. 2 (optional)" onChange={(e) => { const v = e.target.value.replace(',', '.'); set({ naturalPerDay: v === '' || Number.isNaN(Number(v)) || Number(v) < 0 ? undefined : Number(v) }); }} />
        <small className="muted">This sets what Equilibrium means for you. Leave it blank and Mettle uses a fifth of where you started.</small>
      </label>
      <div className="group">
        <Toggle label="Watch at certain times" hint="A note to yourself about when it pulls" checked={!!a.schedule} onChange={(on) => set({ schedule: on ? { days: [true, true, true, true, true, false, false], from: '09:00', to: '18:00' } : undefined })} />
        {a.schedule && (
          <div className="group__body">
            <div className="weekdays" role="group" aria-label="Days">
              {DAYS.map((d, i) => <button key={d} type="button" aria-label={d} aria-pressed={a.schedule!.days[i]} onClick={() => set({ schedule: { ...a.schedule!, days: a.schedule!.days.map((v, j) => (j === i ? !v : v)) } })}>{d.slice(0, 2)}</button>)}
            </div>
            <div className="split">
              <label className="field"><span>From</span><input type="time" className="input" value={a.schedule.from} onChange={(e) => set({ schedule: { ...a.schedule!, from: e.target.value } })} /></label>
              <label className="field"><span>To</span><input type="time" className="input" value={a.schedule.to} onChange={(e) => set({ schedule: { ...a.schedule!, to: e.target.value } })} /></label>
            </div>
          </div>
        )}
        <Toggle label="Set a reward" hint="Something you’ll give yourself" checked={!!a.reward} onChange={(on) => set({ reward: on ? { title: '', at: 25 } : undefined })} />
        {a.reward && (
          <div className="group__body">
            <label className="field"><span>The reward</span><input className="input" value={a.reward.title} placeholder="e.g. A long film night" onChange={(e) => set({ reward: { ...a.reward!, title: e.target.value } })} /></label>
            <label className="field"><span>After how many resisted urges: <b>{a.reward.at}</b></span><input type="range" min={5} max={100} step={5} value={a.reward.at} onChange={(e) => set({ reward: { ...a.reward!, at: Number(e.target.value) } })} /></label>
          </div>
        )}
      </div>
    </Page>
  );
}
