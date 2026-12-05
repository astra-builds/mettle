import { useState } from 'react';
import { Icon } from '../../components/Icons';
import { IconButton, Skeleton } from '../../components/ui';
import { useNav } from '../../state/nav';
import { ACTIVITY_PRESETS, blankData, DEFAULT_STRATEGIES, sampleData } from '../../state/sample';
import { useStore } from '../../state/store';
import type { AppData } from '../../state/types';
import { Etymology, FirstRing, NoErasing } from './Intro';
import { ChooseActivities, ChooseStrategies, Details, type Setup } from './SetupSteps';

const STEPS = 6;

export function Onboarding() {
  const { dispatch } = useStore();
  const nav = useNav();
  const [step, setStep] = useState(0);
  const [struck, setStruck] = useState(false);
  const [loading, setLoading] = useState(false);
  const [setup, setSetup] = useState<Setup>({ activities: [], custom: [], strategies: ['Phone out of reach', 'Wait five minutes'], name: '', reminder: 'evening' });
  const chosen = setup.activities.length + setup.custom.length;

  const enter = (data: AppData) => {
    setLoading(true);
    window.setTimeout(() => { dispatch({ type: 'load', data }); nav.setPhase('app'); }, 1400);
  };

  const fresh = () => {
    const data = blankData(setup.name.trim(), setup.activities, setup.strategies.length ? setup.strategies : DEFAULT_STRATEGIES);
    setup.custom.forEach((name, i) => data.activities.push({ id: `custom${i}`, name, category: 'Other', description: '', goal: '', paused: false }));
    data.selectedActivityId = data.activities[0]?.id ?? '';
    data.settings.eveningReminder = setup.reminder === 'evening';
    data.settings.weeklyReview = setup.reminder !== 'none';
    enter(data);
  };

  if (loading) return <div className="onb onb--loading"><Skeleton label="Preparing your disc" rows={2} /><p>Preparing your disc</p></div>;

  const next = () => setStep(step + 1);
  const blocked = (step === 1 && !struck) || (step === 3 && !chosen);
  const label = step === 0 ? 'Begin' : step === 3 && !chosen ? 'Choose at least one' : 'Continue';

  return (
    <div className="onb">
      <header className="onb__top">
        {step > 0 ? <IconButton icon="back" label="Back" onClick={() => setStep(step - 1)} /> : <span />}
        <ol aria-label={`Step ${step + 1} of ${STEPS + 1}`}>{Array.from({ length: STEPS + 1 }, (_, i) => <li key={i} className={i <= step ? 'is-on' : ''} />)}</ol>
        {step < STEPS ? <button type="button" className="link" onClick={() => enter(sampleData())}>Skip</button> : <span />}
      </header>
      <main className="onb__body scroll" key={step}>
        {step === 0 && <Etymology />}
        {step === 1 && <FirstRing done={struck} onDone={() => setStruck(true)} />}
        {step === 2 && <NoErasing />}
        {step === 3 && <ChooseActivities setup={setup} onChange={setSetup} presets={ACTIVITY_PRESETS} />}
        {step === 4 && <ChooseStrategies setup={setup} onChange={setSetup} />}
        {step === 5 && <Details setup={setup} onChange={setSetup} />}
        {step === STEPS && (
          <>
            <h1>{setup.name.trim() ? `Ready, ${setup.name.trim()}.` : 'Ready when you are.'}</h1>
            <p>Start with a blank disc of your own, or look around a lived-in one first.</p>
            <div className="starts">
              <button type="button" onClick={fresh}><span className="starts__blank" /><span className="row__text"><strong>Start with a blank disc</strong><small>{chosen ? 'With the activities you chose' : 'Add activities whenever you like'}</small></span><Icon name="next" /></button>
              <button type="button" onClick={() => enter({ ...sampleData(), ...(setup.name.trim() ? { name: setup.name.trim() } : {}) })}><span className="starts__full" /><span className="row__text"><strong>Explore six weeks of sample history</strong><small>Rings, sessions, journal and insights filled in</small></span><Icon name="next" /></button>
            </div>
          </>
        )}
      </main>
      {step < STEPS && <footer className="onb__foot"><button type="button" className="btn btn--primary btn--block" disabled={blocked} onClick={next}>{step === 1 && !struck ? 'Tap the disc to continue' : label}</button></footer>}
    </div>
  );
}
