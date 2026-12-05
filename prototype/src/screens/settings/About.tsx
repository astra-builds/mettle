import { Disc } from '../../components/Disc';
import { Page } from '../../components/ui';
import { TEMPER } from '../../lib/temper';

const rings = [TEMPER.straw, TEMPER.straw, TEMPER.bronze, TEMPER.bronze, TEMPER.plum, TEMPER.peacock, TEMPER.ice].map((color) => ({ color, weight: 1, slip: false }));

const PRINCIPLES = [
  ['Awareness over restriction', 'Noticing an impulse matters more than locking it out.'],
  ['Progress over perfection', 'A hard day removes nothing you did before it.'],
  ['Effort over outcomes', 'Resisting counts, even if you give in later.'],
  ['Accountability over guilt', 'Honest records, without shame.'],
  ['Simplicity over complexity', 'A few seconds, then back to your life.'],
];

export function About() {
  return (
    <Page title="About Mettle">
      <div className="hero-disc hero-disc--small"><Disc rings={rings} core={0.16} lustre /></div>
      <p className="lede">Mettle began as a spelling of metal. Steel heated gently takes on colours, from pale straw to deep blue, and comes out tougher. The rings in this app borrow those colours: the stronger the urge, the deeper the shade.</p>
      <ul className="principles">{PRINCIPLES.map(([t, b]) => <li key={t}><strong>{t}</strong><p>{b}</p></li>)}</ul>
      <p className="note">Mettle is a tool for self-awareness and accountability. It is not a medical treatment, and it cannot promise to fix compulsive behaviour. If something feels beyond your control, a doctor or counsellor can help.</p>
    </Page>
  );
}
