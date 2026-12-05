import { useEffect, useRef, useState } from 'react';
import { IconButton, Segmented } from '../../components/ui';
import { stopwatch } from '../../lib/time';
import { useNav } from '../../state/nav';
import { useStore } from '../../state/store';
import { useRecord } from '../../state/useRecord';
import { Wave } from './Wave';

const stageText = (p: number) =>
  p >= 1 ? ['That one passed.', 'You stayed with it the whole way.']
    : p < 0.3 ? ['It’s building.', 'You don’t have to do anything about it.']
      : p < 0.55 ? ['This is the top.', 'It feels permanent here. It isn’t.']
        : p < 0.85 ? ['It’s coming down.', 'Keep your breath slow.']
          : ['Nearly through.', 'Just a little water left.'];

export function RideOut() {
  const { data } = useStore();
  const nav = useNav();
  const record = useRecord();
  const [length, setLength] = useState<'90' | '180' | '300'>('90');
  const [elapsed, setElapsed] = useState(0);
  const [strategy, setStrategy] = useState(0);
  const started = useRef(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((Date.now() - started.current) / 1000), 100);
    return () => window.clearInterval(timer);
  }, []);

  const p = Math.min(1, elapsed / Number(length));
  const [title, body] = stageText(p);
  const inhale = elapsed % 10 < 4;
  const tip = data.strategies[strategy % Math.max(1, data.strategies.length)];

  const finish = (resisted: boolean) => {
    nav.close();
    window.setTimeout(() => record(resisted, resisted ? { strategy: tip } : {}), 340);
  };

  return (
    <div className="ride">
      <header className="ride__top">
        <IconButton icon="close" label="Leave without recording" onClick={nav.close} />
        <Segmented label="Length" value={length} onChange={(v) => { setLength(v); started.current = Date.now(); setElapsed(0); }} options={[['90', '90 sec'], ['180', '3 min'], ['300', '5 min']]} />
      </header>
      <div className="ride__words" aria-live="polite">
        <h1 key={title}>{title}</h1>
        <p>{body}</p>
      </div>
      <div className="ride__breath" aria-hidden="true">
        <span className={`ride__lung${inhale ? ' is-in' : ''}`} />
        <span>{p >= 1 ? 'Rest' : inhale ? 'Breathe in' : 'Breathe out'}</span>
      </div>
      <Wave progress={p} />
      <div className="ride__foot">
        <p className="ride__time" role="timer">{p >= 1 ? 'Done' : stopwatch((Number(length) - elapsed) * 1000 + 999)}</p>
        {tip && p < 1 && (
          <button type="button" className="ride__tip" onClick={() => setStrategy(strategy + 1)}>
            <small>Try this. Tap for another.</small>
            <strong>{tip}</strong>
          </button>
        )}
        <button type="button" className="btn btn--light btn--block" onClick={() => finish(true)}>{p >= 1 ? 'Record this one' : 'It passed'}</button>
        <button type="button" className="btn btn--ghost btn--block" onClick={() => finish(false)}>I gave in</button>
      </div>
    </div>
  );
}
