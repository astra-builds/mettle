import { useEffect } from 'react';
import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { buzz, chime } from '../../lib/feedback';
import { useNav } from '../../state/nav';
import { achievements, points, stage, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { Medal } from './Medal';

export function Celebrate({ ids }: { ids: string[] }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const earned = achievements(data).filter((a) => ids.includes(a.id));
  const rewards = data.rewards.filter((r) => ids.includes(`reward:${r.id}`));
  const newStage = ids.some((i) => i.startsWith('stage:')) ? stage(points(data.events)).current : null;
  const first = earned[0];

  useEffect(() => {
    if (data.settings.sound) [1, 2, 4].forEach((n, i) => window.setTimeout(() => chime(n), i * 190));
    if (data.settings.haptics) buzz([20, 80, 20, 80, 60]);
  }, []);

  return (
    <div className="celebrate" role="dialog" aria-modal="true" aria-label="Milestone reached">
      <div className="celebrate__body scroll">
        <div className="celebrate__emblem">
          <Disc rings={ringsFrom(data.events)} core={0.38} lustre />
          <Medal mark={first?.mark ?? (rewards[0] ? String(rewards[0].target) : '◎')} earned progress={1} large />
        </div>
        <h1>{first?.title ?? (rewards[0] ? 'You earned it' : newStage?.name)}</h1>
        <p>{first ? (first.id === 'hundred' ? 'One hundred times you felt the pull and let it pass. None of them can be taken back.' : first.detail) : newStage ? 'Your metal has taken a new colour.' : `${totals(data.events).resisted} urges resisted.`}</p>
        {earned.slice(1).map((a) => <p key={a.id} className="celebrate__also">Also reached: {a.title}</p>)}
        {newStage && first && <p className="celebrate__also">New temper: {newStage.name}</p>}
        {rewards.map((r) => (
          <div key={r.id} className="celebrate__reward">
            <small>You promised yourself</small>
            <strong>{r.title}</strong>
            {r.claimedAt ? <span>Claimed</span> : <button type="button" className="btn btn--light" onClick={() => { dispatch({ type: 'reward/save', reward: { ...r, claimedAt: Date.now() } }); buzz(30); }}>Claim it</button>}
          </div>
        ))}
      </div>
      <button type="button" className="btn btn--ghost btn--block" autoFocus onClick={nav.close}>Carry on</button>
    </div>
  );
}
