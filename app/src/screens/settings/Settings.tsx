import { LinkRow, Page, Section, Segmented, Toggle } from '../../components/ui';
import { buzz, chime } from '../../lib/feedback';
import { useNav } from '../../state/nav';
import { useStore } from '../../state/store';

export function Settings() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const s = data.settings;
  const set = (patch: Partial<typeof s>) => dispatch({ type: 'settings', patch });

  return (
    <Page title="Settings">
      <label className="profile">
        <span className="profile__mark" aria-hidden="true">{data.name.trim().charAt(0).toUpperCase() || 'M'}</span>
        <span className="field"><span>What should we call you?</span><input className="input" value={data.name} placeholder="Your name" onChange={(e) => dispatch({ type: 'name', name: e.target.value })} /></span>
      </label>
      <Section title="Recording">
        <div className="group">
          <LinkRow icon="phone" title="Quick logging" hint="Record buttons in your notifications" value={s.quickNotification ? 'On' : 'Off'} onClick={() => nav.open({ type: 'quickLog' })} />
          <LinkRow icon="wave" title="Strategies" hint="What helps you hold" value={String(data.strategies.length)} onClick={() => nav.open({ type: 'strategies' })} />
          <LinkRow icon="sound" title="Session sounds" hint="Rain, tide, wind and more, or silence" value={Object.keys(s.soundByKind).length ? 'On' : 'Off'} onClick={() => nav.open({ type: 'sounds' })} />
          <LinkRow icon="bell" title="Reminders" value={s.eveningReminder || s.weeklyReview || s.sessionNudge ? 'On' : 'Off'} onClick={() => nav.open({ type: 'reminders' })} />
        </div>
      </Section>
      <Section title="Appearance">
        <Segmented label="Theme" value={s.theme} onChange={(theme) => set({ theme })} options={[['auto', 'By time of day'], ['day', 'Daylight'], ['night', 'Night']]} />
        <Segmented label="Text size" value={s.textSize} onChange={(textSize) => set({ textSize })} options={[['standard', 'Standard text'], ['large', 'Larger text']]} />
        <div className="group">
          <Toggle label="Strike sound" hint="A soft strike when you record" checked={s.sound} onChange={(sound) => { set({ sound }); if (sound) chime(2); }} />
          <Toggle label="Vibration" hint="A short pulse under your thumb" checked={s.haptics} onChange={(haptics) => { set({ haptics }); if (haptics) buzz(30); }} />
        </div>
      </Section>
      <Section title="Yours">
        <div className="group">
          <LinkRow icon="lock" title="Data and privacy" hint="Export, back up or erase" onClick={() => nav.open({ type: 'dataPrivacy' })} />
          <LinkRow icon="today" title="About Mettle" onClick={() => nav.open({ type: 'about' })} />
          <LinkRow icon="undo" title="Replay the introduction" onClick={() => nav.setPhase('splash')} />
        </div>
      </Section>
      <p className="muted center">Mettle {__APP_VERSION__}. Nothing leaves this phone unless you share it.</p>
    </Page>
  );
}
