import { Page, Toggle } from '../../components/ui';
import { inQuietHours, WEEKLY } from '../../platform/reminders';
import { useNotificationSetting } from '../../platform/useNotificationSetting';
import { useStore } from '../../state/store';
import type { Settings } from '../../state/types';

export function Reminders() {
  const { data, dispatch } = useStore();
  const { request, notice } = useNotificationSetting();
  const s = data.settings;
  const set = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch });
  const turn = (key: 'eveningReminder' | 'weeklyReview' | 'sessionNudge') => (on: boolean) => { set({ [key]: on }); void request(on); };
  const time = (label: string, key: 'eveningTime' | 'quietFrom' | 'quietTo') => (
    <label className="field"><span>{label}</span><input type="time" className="input" value={s[key]} onChange={(e) => e.target.value && set({ [key]: e.target.value })} /></label>
  );

  return (
    <Page title="Reminders">
      <p className="lede">An app about restraint should rarely interrupt. Everything here is yours to switch off.</p>
      {notice && <p className="quote">{notice}</p>}
      <div className="group">
        <Toggle label="Evening reflection" hint="One quiet note a day" checked={s.eveningReminder} onChange={turn('eveningReminder')} />
        {s.eveningReminder && (
          <div className="group__body">
            {time('Time', 'eveningTime')}
            {inQuietHours(s.eveningTime, s) && <p className="error">This falls in your quiet hours, so it won’t be sent.</p>}
          </div>
        )}
        <Toggle label="Weekly review" hint={s.weeklyReview && inQuietHours(`${WEEKLY.hour}:${WEEKLY.minute}`, s) ? 'Sunday 18:00 is inside quiet hours, so it won’t be sent' : 'Sunday at 18:00'} checked={s.weeklyReview} onChange={turn('weeklyReview')} />
        <Toggle label="Session check-in" hint="A single nudge when planned time ends" checked={s.sessionNudge} onChange={turn('sessionNudge')} />
      </div>
      <h2 className="sub">Quiet hours</h2>
      <div className="split">{time('From', 'quietFrom')}{time('Until', 'quietTo')}</div>
    </Page>
  );
}
