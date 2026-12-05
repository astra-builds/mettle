import { useEffect, useState } from 'react';
import { Disc } from '../../components/Disc';
import { TEMPER } from '../../lib/temper';
import { useNav } from '../../state/nav';

const ORDER = [TEMPER.unrated, TEMPER.straw, TEMPER.straw, TEMPER.bronze, TEMPER.bronze, TEMPER.plum, TEMPER.plum, TEMPER.peacock, TEMPER.peacock, TEMPER.ice];

export function Splash() {
  const { setPhase } = useNav();
  const [n, setN] = useState(0);
  useEffect(() => {
    const rings = window.setInterval(() => setN((v) => Math.min(ORDER.length, v + 1)), 190);
    const done = window.setTimeout(() => setPhase('onboarding'), 3800);
    return () => { window.clearInterval(rings); window.clearTimeout(done); };
  }, [setPhase]);

  return (
    <button type="button" className="splash" onClick={() => setPhase('onboarding')} aria-label="Mettle. Press to continue.">
      <span className="splash__disc"><Disc rings={ORDER.slice(0, n).map((color) => ({ color, weight: 1, slip: false }))} core={0.1} lustre /></span>
      <span className="splash__name">Mettle</span>
      <span className="splash__line">What you hold shapes you</span>
    </button>
  );
}
