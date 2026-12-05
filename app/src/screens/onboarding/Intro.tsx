import { useState } from 'react';
import { Disc } from '../../components/Disc';
import type { Ring } from '../../components/discPaint';
import { buzz, chime } from '../../lib/feedback';
import { TEMPER } from '../../lib/temper';

const held = (color: string): Ring => ({ color, weight: 1.1, slip: false });
const HISTORY = [TEMPER.straw, TEMPER.bronze, TEMPER.straw, TEMPER.bronze, TEMPER.plum, TEMPER.bronze, TEMPER.plum, TEMPER.peacock].map(held);

export function Etymology() {
  return (
    <>
      <div className="onb__disc"><Disc rings={HISTORY} core={0.18} lustre /></div>
      <h1>Mettle and metal were once the same word.</h1>
      <p>Both are known by what they hold up to. This is a quiet place to record the urges you let pass.</p>
    </>
  );
}

export function FirstRing({ done, onDone }: { done: boolean; onDone: () => void }) {
  const strike = () => { if (done) return; chime(2); buzz([18, 40, 28]); onDone(); };
  return (
    <>
      <h1>{done ? 'That’s a ring. It stays.' : 'Think of one urge you let pass today.'}</h1>
      <p>{done ? 'Each one you resist adds another. Stronger urges take deeper colours.' : 'Reaching for your phone counts. When you have it, tap the disc.'}</p>
      <div className="forge forge--onb">
        {done && <span className="forge__ripple" />}
        <button type="button" className={`forge__disc${done ? '' : ' is-waiting'}`} onClick={strike} aria-label="Add your first ring">
          <Disc rings={done ? [{ color: TEMPER.bronze, weight: 3, slip: false }] : []} lustre />
          <span className="forge__core"><b>{done ? 1 : 0}</b></span>
        </button>
      </div>
    </>
  );
}

export function NoErasing() {
  const [slipped, setSlipped] = useState(false);
  return (
    <>
      <h1>A slip never erases anything.</h1>
      <p>{slipped ? 'A thin grey ring. Everything inside it is exactly as it was. No streak to break.' : 'Here is a good week. See what giving in once does to it.'}</p>
      <div className="onb__disc"><Disc rings={slipped ? [...HISTORY, { color: TEMPER.slip, weight: 0.7, slip: true }] : HISTORY} core={0.18} lustre /></div>
      <button type="button" className="btn btn--outline" disabled={slipped} onClick={() => { chime(1, true); setSlipped(true); }}>{slipped ? 'Slip added' : 'Add a slip'}</button>
    </>
  );
}
