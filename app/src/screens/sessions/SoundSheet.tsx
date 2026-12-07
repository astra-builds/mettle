import { Sheet } from '../../components/Sheet';
import { SoundPicker, Volume } from '../../components/SoundPicker';
import { activeSession } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { SoundId } from '../../state/types';

/** Changes the sound of the session that is running; the session itself starts and stops it. */
export function SoundSheet() {
  const { data, dispatch } = useStore();
  const session = activeSession(data);
  if (!session) return null;
  const chosen = data.settings.soundByKind;
  const pick = (id?: SoundId) => {
    const next = { ...chosen };
    if (id) next[session.kind] = id; else delete next[session.kind];
    dispatch({ type: 'settings', patch: { soundByKind: next } });
  };
  return (
    <Sheet title="Sound">
      <SoundPicker label={`Sound for ${session.kind}`} value={chosen[session.kind]} onChange={pick} dense />
      {chosen[session.kind] && <Volume value={data.settings.soundVolume} onChange={(soundVolume) => dispatch({ type: 'settings', patch: { soundVolume } })} />}
      <p className="note">It fades in and out gently, and falls quiet when you pause.</p>
    </Sheet>
  );
}
