import { useRef } from 'react';
import { buzz, chime } from '../lib/feedback';
import { uid } from '../lib/time';
import { useNav } from './nav';
import { activeSession, newlyUnlocked } from './selectors';
import { useStore } from './store';
import type { UrgeEvent } from './types';

const recent: number[] = [];

/** The one path by which an urge enters the record, so feedback stays consistent everywhere. */
export function useRecord() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const latest = useRef(data);
  latest.current = data;

  return (resisted: boolean, extra: Partial<UrgeEvent> = {}, options: { tray?: boolean } = {}) => {
    const d = latest.current;
    const session = activeSession(d);
    const activityId = extra.activityId ?? d.selectedActivityId;
    if (!activityId) {
      nav.notify({ message: 'Add something to hold steady against first.', actionLabel: 'Add', action: () => nav.open({ type: 'activityForm' }) });
      return null;
    }
    const event: UrgeEvent = {
      id: uid(), at: Date.now(), resisted, triggers: [], ...extra, activityId,
      sessionId: extra.sessionId ?? (session && !session.pausedAt ? session.id : undefined),
    };
    const next = { ...d, events: [...d.events, event] };
    const fresh = newlyUnlocked(d, next);
    latest.current = next;
    dispatch({ type: 'event/add', event });

    if (d.settings.sound) chime(resisted ? event.intensity ?? 1 : 1, !resisted);
    if (d.settings.haptics) buzz(resisted ? [18, 40, 28] : 14);
    if (options.tray !== false) nav.setTray(event.id);

    const now = Date.now();
    recent.push(now);
    while (recent.length && now - recent[0] > 15_000) recent.shift();
    if (recent.length === 4) nav.notify({ message: 'That’s several in a few seconds. Count only the ones you felt.' });

    // Milestones reached mid-session wait until it ends, so nothing interrupts the work.
    if (fresh.length && event.sessionId && session) nav.notify({ message: 'Milestone reached. It will wait until your session ends.' });
    else if (fresh.length) window.setTimeout(() => nav.open({ type: 'celebrate', ids: fresh }), 1300);
    return event;
  };
}
