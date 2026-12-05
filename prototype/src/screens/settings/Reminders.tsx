import { Page, Toggle } from '../../components/ui';
import { useNav } from '../../state/nav';
import { useStore } from '../../state/store';
import type { Settings } from '../../state/types';

export function Reminders() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const s = data.settings;
  const set = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch });
  const time = (label: string, key: 'eveningTime' | 'quietFrom' | 'quietTo') => (
    <label className="field"><span>{label}</span><input type="time" className="input" value={s[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );

  return (
    <Page title="Reminders">
      <p className="lede">An app about restraint should rarely interrupt. Everything here is yours to switch off.</p>
      <div className="group">
        <Toggle label="Evening reflection" hint="One quiet note a day" checked={s.eveningReminder} onChange={(eveningReminder) => set({ eveningReminder })} />
        {s.eveningReminder && <div className="group__body">{time('Time', 'eveningTime')}</div>}
        <Toggle label="Weekly review" hint="Sunday evening" checked={s.weeklyReview} onChange={(weeklyReview) => set({ weeklyReview })} />
        <Toggle label="Session check-in" hint="A single nudge when planned time ends" checked={s.sessionNudge} onChange={(sessionNudge) => set({ sessionNudge })} />
      </div>
      <h2 className="sub">Quiet hours</h2>
      <div className="split">{time('From', 'quietFrom')}{time('Until', 'quietTo')}</div>
      <button type="button" className="btn btn--outline btn--block" onClick={() => nav.notify({ kind: 'reminder', message: 'Before the day closes: was there a moment you’re glad you waited?', actionLabel: 'Write', action: () => nav.open({ type: 'journalForm' }) })}>Show me what a reminder looks like</button>
    </Page>
  );
}
