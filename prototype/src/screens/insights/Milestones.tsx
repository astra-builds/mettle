import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { IconButton, Section } from '../../components/ui';
import { duration, plural, shortDate } from '../../lib/time';
import { useNav } from '../../state/nav';
import { achievements, points, records, sessionMs, stage, STAGES, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { Meter } from './Charts';
import { Medal } from './Medal';

export function Milestones() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const resisted = totals(data.events).resisted;
  const pts = points(data.events);
  const s = stage(pts);
  const best = records(data);
  const list = achievements(data);

  return (
    <>
      <div className="lifetime">
        <div className="hero-disc"><Disc rings={ringsFrom(data.events)} core={0.1} lustre label={`Every record as a ring: ${resisted} resisted`} /></div>
        <h2 className="headline">{s.current.name}</h2>
        <p className="muted">{plural(resisted, 'urge')} resisted, each one still in the metal</p>
      </div>
      <Section title="Temper">
        <div className="temper" aria-label={`Stage ${s.index + 1} of ${STAGES.length}: ${s.current.name}`} role="img">
          {STAGES.map((x, i) => <span key={x.name} className={i <= s.index ? 'is-reached' : ''} style={{ '--c': x.color, '--fill': i < s.index ? 1 : i === s.index ? s.progress : 0 } as React.CSSProperties}><i /><small>{x.name.split(' ')[0]}</small></span>)}
        </div>
        <p>{s.next ? `${(s.next.at - pts).toLocaleString('en-GB')} effort points until ${s.next.name}.` : 'The final temper.'}</p>
        <p className="note">Mild urges earn 10 points, moderate 15, strong 20, very strong 30. Points are never taken away.</p>
      </Section>
      <Section title="Milestones">
        <ul className="medals">
          {list.map((a) => (
            <li key={a.id}>
              <Medal mark={a.mark} earned={a.have >= a.need} progress={a.have / a.need} />
              <strong>{a.title}</strong>
              <small>{a.have >= a.need ? a.detail : `${a.have} of ${a.need}`}</small>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Rewards you promised yourself" aside={<IconButton icon="plus" label="New reward" onClick={() => nav.open({ type: 'rewardForm' })} />}>
        {data.rewards.length === 0 && <p className="muted">Choose something to give yourself at a number that means something to you.</p>}
        <div className="stack">
          {[...data.rewards].sort((a, b) => a.target - b.target).map((r) => (
            <div key={r.id} className="reward">
              <button type="button" className="reward__main" onClick={() => nav.open({ type: 'rewardForm', id: r.id })}>
                <strong>{r.title}</strong>
                <Meter value={resisted / r.target} label={r.claimedAt ? `Claimed ${shortDate(r.claimedAt)}` : resisted >= r.target ? 'Earned' : `${resisted} of ${r.target} resisted`} />
              </button>
              {!r.claimedAt && resisted >= r.target && <button type="button" className="btn btn--primary" onClick={() => { dispatch({ type: 'reward/save', reward: { ...r, claimedAt: Date.now() } }); nav.notify({ message: 'Claimed. You earned it.' }); }}>Claim</button>}
            </div>
          ))}
        </div>
      </Section>
      <Section title="Personal records">
        <ul className="compare">
          <li><span>Most resisted in a day</span><strong>{best.bestDay ? `${best.bestDay[1]}, on ${shortDate(best.bestDay[0])}` : 'Not yet'}</strong></li>
          <li><span>Longest session</span><strong>{best.longest ? duration(sessionMs(best.longest)) : 'Not yet'}</strong></li>
          <li><span>Days with a resisted urge</span><strong>{best.days}</strong></li>
        </ul>
      </Section>
    </>
  );
}
