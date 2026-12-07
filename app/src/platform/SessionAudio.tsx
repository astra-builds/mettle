import { useEffect, useRef } from 'react';
import { chime } from '../lib/feedback';
import { keepAwake } from '../lib/wakeLock';
import { engine } from '../sound/soundscapes';
import { activeSession } from '../state/selectors';
import { useStore } from '../state/store';

/**
 * The session owns the sound, not the screen: it keeps playing when the session is minimised, falls quiet
 * when paused, and fades away when the session ends.
 */
export function SessionAudio() {
  const { data } = useStore();
  const session = activeSession(data);
  const sound = session ? data.settings.soundByKind[session.kind] : undefined;
  const paused = !!session?.pausedAt;
  const playing = !!session && !paused && !!sound;
  const volume = useRef(data.settings.soundVolume);
  volume.current = data.settings.soundVolume;

  useEffect(() => {
    if (!playing || !sound) return;
    engine.locked = true;
    engine.play(sound, volume.current);
    const release = keepAwake();
    return () => { release(); engine.stop(3); engine.locked = false; };
  }, [playing, sound, session?.id]);

  useEffect(() => engine.setVolume(data.settings.soundVolume), [data.settings.soundVolume]);

  // One soft bell when the planned time is up. The session carries on: the bell only says so.
  const end = session?.plannedMin && !paused ? session.startedAt + session.pausedMs + session.plannedMin * 60_000 : null;
  useEffect(() => {
    if (!end || !data.settings.sound) return;
    const wait = end - Date.now();
    if (wait <= 0 || wait > 6 * 3_600_000) return;
    const timer = window.setTimeout(() => chime(1, true), wait);
    return () => window.clearTimeout(timer);
  }, [end, data.settings.sound]);

  return null;
}
