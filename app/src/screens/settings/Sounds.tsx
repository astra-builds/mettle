import { Chips, Page } from '../../components/ui';
import { Volume } from '../../components/SoundPicker';
import { SOUNDS, engine } from '../../sound/soundscapes';
import { KINDS } from '../sessions/Sessions';
import { useStore } from '../../state/store';
import type { SoundId } from '../../state/types';

const OPTIONS: { value: SoundId | 'none'; label: string }[] = [{ value: 'none', label: 'Silence' }, ...SOUNDS.map((s) => ({ value: s.id, label: s.name }))];

export function Sounds() {
  const { data, dispatch } = useStore();
  const { soundByKind: chosen, soundVolume } = data.settings;

  const choose = (kind: (typeof KINDS)[number]['kind'], value: SoundId | 'none') => {
    const next = { ...chosen };
    if (value === 'none') delete next[kind]; else next[kind] = value;
    dispatch({ type: 'settings', patch: { soundByKind: next } });
    if (value !== 'none') engine.preview(value, soundVolume);
    else engine.stop(1);
  };

  return (
    <Page title="Session sounds">
      <p className="lede">Quiet sound for a session, if you want it. Every one is made on your phone from soft noise and a few tones: nothing to download, nothing licensed, and it never repeats.</p>
      {KINDS.map(({ kind }) => (
        <section key={kind} className="section">
          <div className="section__head"><h2>{kind}</h2></div>
          <Chips scroll label={`Sound for ${kind}`} options={OPTIONS} selected={[chosen[kind] ?? 'none']} onToggle={(v) => choose(kind, v)} />
        </section>
      ))}
      <Volume value={soundVolume} onChange={(v) => { dispatch({ type: 'settings', patch: { soundVolume: v } }); engine.setVolume(v); }} />
      <p className="note">Silence is always the starting point. While a sound plays, Mettle keeps the screen awake so Android doesn’t cut it off, and it fades out when the session ends or is paused.</p>
    </Page>
  );
}
