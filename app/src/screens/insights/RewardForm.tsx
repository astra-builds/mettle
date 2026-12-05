import { useState } from 'react';
import { Sheet } from '../../components/Sheet';
import { uid } from '../../lib/time';
import { useNav } from '../../state/nav';
import { totals } from '../../state/selectors';
import { useStore } from '../../state/store';

export function RewardForm({ id }: { id?: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const existing = data.rewards.find((r) => r.id === id);
  const now = totals(data.events).resisted;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [target, setTarget] = useState(String(existing?.target ?? Math.ceil((now + 20) / 25) * 25));
  const n = Number(target);
  const valid = title.trim() && Number.isInteger(n) && n > 0;

  return (
    <Sheet title={existing ? 'Edit reward' : 'Promise yourself something'}>
      <label className="field"><span>The reward</span><input className="input" value={title} placeholder="e.g. Tickets to that concert" onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="field"><span>Unlocks at this many resisted urges</span><input className="input" type="number" min={1} inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
      <p className="muted">You have {now} so far.</p>
      <button type="button" className="btn btn--primary btn--block" disabled={!valid} onClick={() => { dispatch({ type: 'reward/save', reward: { ...existing, id: existing?.id ?? uid(), title: title.trim(), target: n } }); nav.close(); nav.notify({ message: 'Reward saved.' }); }}>Save reward</button>
      {existing && <button type="button" className="btn btn--text-danger btn--block" onClick={() => { dispatch({ type: 'reward/delete', id: existing.id }); nav.close(); nav.notify({ message: 'Reward removed.' }); }}>Remove reward</button>}
    </Sheet>
  );
}
