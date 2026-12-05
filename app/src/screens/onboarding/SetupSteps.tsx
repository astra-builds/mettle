import { useState } from 'react';
import { Icon } from '../../components/Icons';
import { Chips } from '../../components/ui';
import { DEFAULT_STRATEGIES } from '../../state/defaults';
import type { Activity } from '../../state/types';

export interface Setup { activities: string[]; custom: string[]; strategies: string[]; name: string; reminder: 'evening' | 'weekly' | 'none' }
interface Props { setup: Setup; onChange: (s: Setup) => void }

const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function ChooseActivities({ setup, onChange, presets }: Props & { presets: Omit<Activity, 'paused'>[] }) {
  const [text, setText] = useState('');
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (v && !setup.custom.includes(v)) onChange({ ...setup, custom: [...setup.custom, v] });
    setText('');
  };
  return (
    <>
      <h1>What pulls at you?</h1>
      <p>Pick one or two to start. You can change these any time.</p>
      <div className="choices">
        {presets.map((p) => (
          <button key={p.id} type="button" aria-pressed={setup.activities.includes(p.id)} onClick={() => onChange({ ...setup, activities: flip(setup.activities, p.id) })}>
            <span className="row__text"><strong>{p.name}</strong><small>{p.description}</small></span>
            <i><Icon name="check" size={16} /></i>
          </button>
        ))}
        {setup.custom.map((c) => (
          <button key={c} type="button" aria-pressed onClick={() => onChange({ ...setup, custom: setup.custom.filter((x) => x !== c) })}>
            <span className="row__text"><strong>{c}</strong><small>Your own. Tap to remove.</small></span><i><Icon name="check" size={16} /></i>
          </button>
        ))}
      </div>
      <form className="adder" onSubmit={add}>
        <input className="input" aria-label="Something else" placeholder="Something else" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn btn--outline" disabled={!text.trim()}>Add</button>
      </form>
    </>
  );
}

export function ChooseStrategies({ setup, onChange }: Props) {
  const options = [...DEFAULT_STRATEGIES, 'Drink some water', 'Message a friend', 'Stand up and stretch'];
  return (
    <>
      <h1>What has helped before?</h1>
      <p>We’ll offer these back to you when an urge is at its strongest.</p>
      <div className="onb__chips"><Chips label="Strategies" options={options.map((s) => ({ value: s, label: s }))} selected={setup.strategies} onToggle={(s) => onChange({ ...setup, strategies: flip(setup.strategies, s) })} /></div>
    </>
  );
}

export function Details({ setup, onChange }: Props) {
  const reminders: [Setup['reminder'], string, string][] = [
    ['evening', 'One quiet note each evening', 'And a weekly review on Sunday'],
    ['weekly', 'Only the weekly review', 'Once, on Sunday'],
    ['none', 'Nothing at all', 'You’ll come when you want to'],
  ];
  return (
    <>
      <h1>Last, on your terms.</h1>
      <label className="field"><span>Your name, if you like</span><input className="input" value={setup.name} autoComplete="given-name" placeholder="Leave blank to skip" onChange={(e) => onChange({ ...setup, name: e.target.value })} /></label>
      <p className="label">How often may Mettle interrupt you?</p>
      <div className="choices" role="radiogroup" aria-label="Reminders">
        {reminders.map(([v, title, hint]) => (
          <button key={v} type="button" role="radio" aria-checked={setup.reminder === v} onClick={() => onChange({ ...setup, reminder: v })}>
            <span className="row__text"><strong>{title}</strong><small>{hint}</small></span><i><Icon name="check" size={16} /></i>
          </button>
        ))}
      </div>
      <p className="private"><Icon name="lock" size={18} />No account. Everything stays on this phone.</p>
    </>
  );
}
