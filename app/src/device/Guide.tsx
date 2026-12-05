import { Segmented } from '../components/ui';
import { useNav, type Screen } from '../state/nav';
import { activeSession } from '../state/selectors';
import { sampleData } from '../dev/sample';
import { blankData } from '../state/defaults';
import type { AppData } from '../state/types';
import { useStore } from '../state/store';

/** Reviewer's controls. They sit outside the phone and are not part of the product. */
export function Guide() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const app = (then: () => void) => { if (nav.phase !== 'app') nav.setPhase('app'); else nav.reset(); window.setTimeout(then, 30); };
  const show = (s: Screen) => app(() => nav.open(s));
  const live = activeSession(data);
  const load = (next: AppData) => dispatch({ type: 'load', data: { ...next, settings: { ...next.settings, theme: data.settings.theme } } });
  const started = (next: AppData) => ({ ...next, onboarded: true });
  // Loads the sample history just past a hundred, so the moment is consistent with the record.
  const milestone = () => {
    const sample = sampleData();
    const extra = sample.events.filter((e) => e.resisted).slice(-3).map((e, i) => ({ ...e, id: `m${i}`, at: Date.now() - (3 - i) * 1000 }));
    load({ ...sample, events: [...sample.events, ...extra] });
    show({ type: 'celebrate', ids: ['hundred', 'reward:r1'] });
  };

  return (
    <aside className="guide" aria-label="Prototype controls">
      <h2>Developer controls</h2>
      <p>Only in development builds. Anything loaded here replaces your saved records.</p>
      <h3>Start from</h3>
      <button type="button" onClick={() => { load(blankData()); nav.setPhase('splash'); }}>First launch and onboarding</button>
      <button type="button" onClick={() => { load(sampleData()); nav.setPhase('app'); }}>Six weeks of sample history</button>
      <button type="button" onClick={() => { load(started(blankData('', ['phone', 'social']))); nav.setPhase('app'); }}>First day, nothing recorded</button>
      <button type="button" onClick={() => { load(started(blankData())); nav.setPhase('app'); }}>Completely empty</button>
      <h3>Jump to</h3>
      <button type="button" onClick={() => show({ type: 'rideOut' })}>Riding out an urge</button>
      <button type="button" onClick={() => show(live ? { type: 'session' } : { type: 'sessionStart' })}>A session</button>
      {live && <button type="button" onClick={() => dispatch({ type: 'session/skip', minutes: 10 })}>Skip session ahead 10 min</button>}
      <button type="button" onClick={() => show({ type: 'weeklyReview' })}>Weekly review</button>
      <button type="button" onClick={milestone}>A milestone moment</button>
      <h3>Light</h3>
      <Segmented label="Theme" value={data.settings.theme} onChange={(theme) => dispatch({ type: 'settings', patch: { theme } })} options={[['auto', 'Auto'], ['day', 'Day'], ['night', 'Night']]} />
      <p className="guide__tip">With the sample history, three more resisted urges reach a hundred.</p>
    </aside>
  );
}
