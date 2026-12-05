import { useState } from 'react';
import { IconButton } from '../../components/ui';
import { notificationPermission } from '../../platform/notifications';
import { useNav } from '../../state/nav';
import { ACTIVITY_PRESETS, blankData } from '../../state/defaults';
import { useStore } from '../../state/store';
import { uid } from '../../lib/time';
import type { AppData } from '../../state/types';
import { Etymology, FirstRing, NoErasing } from './Intro';
import { ChooseActivities, ChooseStrategies, Details, type Setup } from './SetupSteps';

export function Onboarding() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  // Replaying the introduction shows the idea again and must never touch saved records.
  const replay = data.onboarded;
  const steps = replay ? 3 : 6;
  const [step, setStep] = useState(0);
  const [struck, setStruck] = useState(false);
  const [setup, setSetup] = useState<Setup>({ activities: [], custom: [], strategies: ['Phone out of reach', 'Wait five minutes'], name: '', reminder: 'evening' });
  const chosen = setup.activities.length + setup.custom.length;
  const last = step === steps - 1;

  const begin = (next: AppData) => {
    dispatch({ type: 'load', data: { ...next, onboarded: true } });
    nav.setPhase('app');
  };

  const finish = () => {
    if (replay) return nav.setPhase('app');
    const fresh = blankData(setup.name.trim(), setup.activities, setup.strategies);
    setup.custom.forEach((name) => fresh.activities.push({ id: uid(), name, category: 'Other', description: '', goal: '', paused: false }));
    fresh.selectedActivityId = fresh.activities[0]?.id ?? '';
    fresh.settings.eveningReminder = setup.reminder === 'evening';
    fresh.settings.weeklyReview = setup.reminder !== 'none';
    begin(fresh);
    if (setup.reminder !== 'none') void notificationPermission(true);
  };

  const blocked = (step === 1 && !struck) || (step === 3 && !chosen);
  const label = step === 1 && !struck ? 'Tap the disc to continue'
    : step === 3 && !chosen ? 'Choose at least one'
      : last ? (replay ? 'Back to Mettle' : 'Start using Mettle')
        : step === 0 ? 'Begin' : 'Continue';

  return (
    <div className="onb">
      <header className="onb__top">
        {step > 0 ? <IconButton icon="back" label="Back" onClick={() => setStep(step - 1)} /> : <span />}
        <ol aria-label={`Step ${step + 1} of ${steps}`}>{Array.from({ length: steps }, (_, i) => <li key={i} className={i <= step ? 'is-on' : ''} />)}</ol>
        <button type="button" className="link" onClick={() => (replay ? nav.setPhase('app') : begin(blankData(setup.name.trim())))}>Skip</button>
      </header>
      <main className="onb__body scroll" key={step}>
        {step === 0 && <Etymology />}
        {step === 1 && <FirstRing done={struck} onDone={() => setStruck(true)} />}
        {step === 2 && <NoErasing />}
        {step === 3 && <ChooseActivities setup={setup} onChange={setSetup} presets={ACTIVITY_PRESETS} />}
        {step === 4 && <ChooseStrategies setup={setup} onChange={setSetup} />}
        {step === 5 && <Details setup={setup} onChange={setSetup} />}
      </main>
      <footer className="onb__foot"><button type="button" className="btn btn--primary btn--block" disabled={blocked} onClick={() => (last ? finish() : setStep(step + 1))}>{label}</button></footer>
    </div>
  );
}
