import { MIN } from '../lib/time';
import { activeSession } from '../state/selectors';
import type { AppData, Settings } from '../state/types';

export const REMINDER_IDS = { evening: 1, weekly: 2, session: 3, quick: 4 } as const;
export const QUICK_ACTIONS = 'quick-record';
export const WEEKLY = { weekday: 1, hour: 18, minute: 0 }; // Sunday

export type Opens = 'journal' | 'review' | 'session' | 'today';

export interface Reminder {
  id: number;
  title: string;
  body: string;
  opens: Opens;
  /** Repeats at this local time. Weekday 1 is Sunday. */
  on?: { weekday?: number; hour: number; minute: number };
  at?: number;
  /** Stays in the shade with record buttons. */
  pinned?: boolean;
}

const minutes = (clock: string) => {
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + m;
};

export function inQuietHours(clock: string, { quietFrom, quietTo }: Pick<Settings, 'quietFrom' | 'quietTo'>): boolean {
  const t = minutes(clock);
  const from = minutes(quietFrom);
  const to = minutes(quietTo);
  return from <= to ? t >= from && t < to : t >= from || t < to;
}

const clockAt = (t: number) => `${new Date(t).getHours()}:${new Date(t).getMinutes()}`;

/** Everything that should currently be scheduled. Nothing is ever planned inside quiet hours. */
export function planReminders(data: AppData, now = Date.now()): Reminder[] {
  const s = data.settings;
  if (!data.onboarded) return [];
  const plan: Reminder[] = [];
  const time = (hour: number, minute: number) => `${hour}:${minute}`;

  if (s.eveningReminder && s.eveningTime && !inQuietHours(s.eveningTime, s)) {
    const [hour, minute] = s.eveningTime.split(':').map(Number);
    plan.push({ id: REMINDER_IDS.evening, title: 'Before the day closes', body: 'Was there a moment you’re glad you waited?', opens: 'journal', on: { hour, minute } });
  }
  if (s.weeklyReview && !inQuietHours(time(WEEKLY.hour, WEEKLY.minute), s)) {
    plan.push({ id: REMINDER_IDS.weekly, title: 'Your week is ready', body: 'Four short pages, about two minutes.', opens: 'review', on: WEEKLY });
  }
  const session = activeSession(data);
  if (s.sessionNudge && session?.plannedMin && !session.pausedAt) {
    const at = session.startedAt + session.pausedMs + session.plannedMin * MIN;
    if (at > now && !inQuietHours(clockAt(at), s)) {
      plan.push({ id: REMINDER_IDS.session, title: `${session.kind} time is up`, body: 'Close the session whenever you’re ready.', opens: 'session', at });
    }
  }
  if (s.quickNotification && data.activities.some((a) => a.id === data.selectedActivityId)) {
    const name = data.activities.find((a) => a.id === data.selectedActivityId)!.name;
    plan.push({ id: REMINDER_IDS.quick, title: name, body: 'Record it without looking for the app.', opens: 'today', pinned: true });
  }
  return plan;
}
