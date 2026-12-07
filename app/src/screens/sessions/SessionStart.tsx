import { useState } from 'react';
import { Sheet } from '../../components/Sheet';
import { Chips, Segmented } from '../../components/ui';
import { useNav } from '../../state/nav';
import { activeSession, trackable } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { SessionKind } from '../../state/types';
import { SoundPicker, Volume } from '../../components/SoundPicker';
import { engine } from '../../sound/soundscapes';
import type { SoundId } from '../../state/types';
import { KINDS } from './Sessions';

type Length = '10' | '25' | '45' | '60' | '90' | 'open';

export function SessionStart({ kind: preset, planId }: { kind?: string; planId?: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const planned = data.plans.find((p) => p.id === planId);
  const [kind, setKind] = useState<SessionKind>(planned?.kind ?? (preset as SessionKind) ?? 'Studying');
  const suggested = KINDS.find((k) => k.kind === kind)!.minutes;
  const [length, setLength] = useState<Length>(planned ? (String(planned.minutes) as Length) : suggested === 30 ? '25' : (String(suggested) as Length));
  const [activityId, setActivity] = useState(planned?.activityId ?? data.selectedActivityId);
  const sound = data.settings.soundByKind[kind];
  const chooseSound = (id?: SoundId) => {
    const next = { ...data.settings.soundByKind };
    if (id) next[kind] = id; else delete next[kind];
    dispatch({ type: 'settings', patch: { soundByKind: next } });
    if (id) engine.preview(id, data.settings.soundVolume);
    else engine.stop(1);
  };
  const list = trackable(data);

  const begin = () => {
    if (!activeSession(data)) dispatch({ type: 'session/start', session: { kind, activityId, plannedMin: length === 'open' ? undefined : Number(length) } });
    if (activityId) dispatch({ type: 'activity/select', id: activityId });
    nav.swap({ type: 'session' });
  };

  return (
    <Sheet title={planned ? `Planned ${kind.toLowerCase()}` : 'New session'}>
      {planned?.strategy && <p className="quote">If it pulls: {planned.strategy}</p>}
      <Chips label="Kind of session" options={KINDS.map((k) => ({ value: k.kind, label: k.kind }))} selected={[kind]} onToggle={setKind} />
      <p className="label">How long?</p>
      <Segmented label="Length" value={length} onChange={setLength} options={[['10', '10'], ['25', '25'], ['45', '45'], ['60', '60'], ['90', '90'], ['open', 'Open']]} />
      {list.length > 0 && (
        <>
          <p className="label">What are you likely to reach for?</p>
          <Chips scroll label="Activity" options={list.map((a) => ({ value: a.id, label: a.name }))} selected={[activityId]} onToggle={setActivity} />
        </>
      )}
      <p className="label">Sound</p>
      <SoundPicker label="Sound for this session" value={sound} onChange={chooseSound} dense />
      {sound && <Volume value={data.settings.soundVolume} onChange={(soundVolume) => { dispatch({ type: 'settings', patch: { soundVolume } }); engine.setVolume(soundVolume); }} />}
      <button type="button" className="btn btn--primary btn--block" onClick={begin}>Begin {kind.toLowerCase()}</button>
    </Sheet>
  );
}
