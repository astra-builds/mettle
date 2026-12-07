import { describe, expect, it } from 'vitest';
import { inQuietHours, planReminders, REMINDER_IDS } from '../src/platform/reminders';
import { blankData } from '../src/state/defaults';
import type { AppData, Settings } from '../src/state/types';

const NOON = new Date(2026, 11, 7, 12, 0).getTime();
const data = (settings: Partial<Settings> = {}, rest: Partial<AppData> = {}): AppData => {
  const base = blankData('', ['phone']);
  return { ...base, onboarded: true, ...rest, settings: { ...base.settings, ...settings } };
};
const ids = (d: AppData) => planReminders(d, NOON).map((r) => r.id);
const studying = (patch = {}) => ({ sessions: [{ id: 's', kind: 'Studying' as const, activityId: 'phone', startedAt: NOON, plannedMin: 45, pausedMs: 0, ...patch }] });

describe('quiet hours', () => {
  const night = { quietFrom: '22:30', quietTo: '07:30' };
  it.each([['23:00', true], ['02:15', true], ['22:30', true], ['07:30', false], ['21:30', false]])('%s across midnight: %s', (time, quiet) => {
    expect(inQuietHours(time, night)).toBe(quiet);
  });
  it('handles a daytime window', () => {
    expect(inQuietHours('13:00', { quietFrom: '12:00', quietTo: '14:00' })).toBe(true);
    expect(inQuietHours('15:00', { quietFrom: '12:00', quietTo: '14:00' })).toBe(false);
  });
});

describe('reminder plan', () => {
  it('is empty until someone asks for something', () => {
    expect(ids(data())).toEqual([]);
    expect(ids(data({ eveningReminder: true }, { onboarded: false }))).toEqual([]);
  });

  it('schedules the evening note at the chosen time, unless that is quiet', () => {
    expect(planReminders(data({ eveningReminder: true, eveningTime: '20:15' }), NOON)[0].on).toEqual({ hour: 20, minute: 15 });
    expect(ids(data({ eveningReminder: true, eveningTime: '23:00' }))).toEqual([]);
  });

  it('nudges when a session’s planned time ends, allowing for pauses', () => {
    const [nudge] = planReminders(data({ sessionNudge: true }, studying({ pausedMs: 60_000 })), NOON);
    expect(nudge.at).toBe(NOON + 46 * 60_000);
  });

  it('does not nudge a paused or finished session', () => {
    expect(ids(data({ sessionNudge: true }, studying({ pausedAt: NOON })))).toEqual([]);
    expect(ids(data({ sessionNudge: true }, studying({ endedAt: NOON })))).toEqual([]);
  });

  it('nudges for a planned session on its own weekdays, with the strategy it chose', () => {
    const plans = [{ id: 'p', kind: 'Studying' as const, activityId: 'phone', time: '19:00', minutes: 45, days: [true, false, true, false, false, false, false], strategy: 'Phone out of reach', nudge: true }];
    const nudges = planReminders(data({}, { plans }), NOON);
    expect(nudges.map((n) => n.on)).toEqual([{ weekday: 2, hour: 19, minute: 0 }, { weekday: 4, hour: 19, minute: 0 }]);
    expect(nudges[0]).toMatchObject({ opens: 'plan', planId: 'p', body: 'If it pulls: Phone out of reach' });
    expect(new Set(nudges.map((n) => n.id)).size).toBe(2);
  });

  it('sends no nudge for a plan that did not ask for one, or that falls in quiet hours', () => {
    const base = { id: 'p', kind: 'Reading' as const, activityId: 'phone', minutes: 25, days: Array(7).fill(true) };
    expect(planReminders(data({}, { plans: [{ ...base, time: '19:00', nudge: false }] }), NOON)).toEqual([]);
    expect(planReminders(data({}, { plans: [{ ...base, time: '23:30', nudge: true }] }), NOON)).toEqual([]);
  });

  it('pins record buttons named for the chosen activity', () => {
    const [pinned] = planReminders(data({ quickNotification: true }), NOON);
    expect(pinned).toMatchObject({ id: REMINDER_IDS.quick, title: 'Phone checking', pinned: true });
  });
});
