import { useRef } from 'react';
import { buzz, chime } from '../lib/feedback';
import { uid } from '../lib/time';
import { useNav } from './nav';
import { achievements, activeSession, points, stage, totals } from './selectors';
import { useStore } from './store';
import type { AppData, UrgeEvent } from './types';

function unlockedIds(data: AppData): string[] {
  const resisted = totals(data.events).resisted;
  return [
    ...achievements(data).filter((a) => a.have >= a.need).map((a) => a.id),
    ...data.rewards.filter((r) => !r.claimedAt && resisted >= r.target).map((r) => `reward:${r.id}`),
    `stage:${stage(points(data.events)).index}`,
  ];
}

const recent: number[] = [];
let held: string[] = [];

/** Milestones reached mid-session wait here, so nothing interrupts the work. */
export const takeHeld = () => held.splice(0);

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
    const before = new Set(unlockedIds(d));
    const fresh = unlockedIds(next).filter((id) => !before.has(id) && id !== 'stage:0');
    latest.current = next;
    dispatch({ type: 'event/add', event });

    if (d.settings.sound) chime(resisted ? event.intensity ?? 1 : 1, !resisted);
    if (d.settings.haptics) buzz(resisted ? [18, 40, 28] : 14);
    if (options.tray !== false) nav.setTray(event.id);

    const now = Date.now();
    recent.push(now);
    while (recent.length && now - recent[0] > 15_000) recent.shift();
    if (recent.length === 4) nav.notify({ message: 'That’s several in a few seconds. Count only the ones you felt.' });

    if (fresh.length && event.sessionId && session) {
      held = [...held, ...fresh];
      nav.notify({ message: 'Milestone reached. It will wait until your session ends.' });
    } else if (fresh.length) {
      window.setTimeout(() => nav.open({ type: 'celebrate', ids: fresh }), 1300);
    }
    return event;
  };
}
