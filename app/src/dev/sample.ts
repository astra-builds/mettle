import { DAY, HOUR, MIN, addDays, startOfDay } from '../lib/time';
import { readAll } from '../progress/journey';
import { seeded } from './rng';
import { ACTIVITY_PRESETS, blankData } from '../state/defaults';
import type { AppData, Checkin, Intensity, JournalEntry, JourneyStage, Session, SessionKind, UrgeEvent } from '../state/types';

const SPAN = 70; // days of history
const HOURS = [9, 9, 10, 11, 11, 14, 15, 16, 18, 20, 21, 21, 22, 22, 22, 23];
const IDS = ['phone', 'social', 'youtube', 'snacks', 'later'];

/**
 * Urges a day, at p = 0 (oldest) to 1 (today). Phone and social ease off, snacking falls away for good
 * about six weeks ago, studying on YouTube stays put, and putting things off is too rare to read.
 */
const rate = (id: string, p: number) =>
  id === 'phone' ? 1.7 - 1.15 * p : id === 'social' ? 0.75 - 0.45 * p : id === 'youtube' ? 0.5 - 0.1 * p : id === 'snacks' ? 0.95 : 0.3;

export function sampleData(now = Date.now()): AppData {
  const today = startOfDay(now);
  const pick = <T,>(rand: () => number, list: T[]) => list[Math.floor(rand() * list.length)];

  const build = (scale: number) => {
    const rand = seeded(1207);
    let n = 0;
    const events: UrgeEvent[] = [];
    const acc: Record<string, number> = {};
    const seen: Record<string, number> = {};
    const triggersFor = (id: string, hour: number) => {
      const pool = id === 'snacks' ? ['Tired', 'Stressed', 'Alone', 'Bored']
        : id === 'youtube' ? ['Long study stretch', 'Bored', 'Tired']
          : id === 'later' ? ['Stressed', 'Tired']
            : hour >= 21 ? ['Tired', 'Alone', 'Bored'] : ['Notification', 'Bored', 'Long study stretch'];
      return rand() < 0.75 ? [pick(rand, pool)] : [];
    };
    const make = (id: string, at: number, p: number, extra: Partial<UrgeEvent> = {}): UrgeEvent => {
      const hour = new Date(at).getHours();
      const i = seen[id] = (seen[id] ?? 0) + 1;
      // Early on urges are heavier; later ones lighter. A fifth are slips, and are not counted as resisted.
      const heavy = Math.round(2.4 - 1.6 * p + (hour >= 21 ? 0.6 : 0) + (rand() - 0.5));
      const intensity = rand() < 0.85 ? (Math.min(4, Math.max(1, heavy)) as Intensity) : undefined;
      return {
        id: `e${++n}`, activityId: id, at, resisted: i % 5 !== 0, intensity, triggers: triggersFor(id, hour),
        strategy: rand() < 0.6 ? pick(rand, ['Phone out of reach', 'Phone out of reach', 'Back to the task', 'Wait five minutes', 'Three slow breaths', 'Take a short walk']) : undefined,
        ...extra,
      };
    };
    const when = (d: number) => addDays(today, -d) + pick(rand, HOURS) * HOUR + Math.floor(rand() * 59) * MIN;

    for (let d = SPAN; d >= 1; d--) {
      const p = 1 - d / SPAN;
      for (const id of IDS) {
        let count: number;
        if (id === 'snacks' && p >= 0.4) {
          count = d % 9 === 0 ? 1 : 0; // since then: one now and then, mild, always resisted
        } else {
          acc[id] = (acc[id] ?? 0) + rate(id, p) * scale;
          count = Math.floor(acc[id]);
          acc[id] -= count;
        }
        for (let k = 0; k < count; k++) {
          const e = make(id, when(d), p);
          events.push(id === 'snacks' && p >= 0.4 ? { ...e, resisted: true, intensity: 1 } : e);
        }
      }
    }

    // Sessions: the older ones were harder.
    const kinds: SessionKind[] = ['Studying', 'Studying', 'Working', 'Reading', 'Studying', 'Winding down'];
    const sessions: Session[] = [];
    [1, 2, 4, 5, 8, 10, 12, 15, 18, 22, 25, 31, 38, 47, 55, 63].forEach((d, i) => {
      const kind = kinds[i % kinds.length];
      const p = 1 - d / SPAN;
      const start = addDays(today, -d) + (kind === 'Winding down' ? 21.75 : 8.5 + (i % 3) * 5) * HOUR;
      const mins = [60, 52, 45, 25, 75, 30][i % 6];
      const activityId = kind === 'Winding down' ? 'phone' : 'youtube';
      sessions.push({ id: `s${d}`, kind, activityId, startedAt: start, endedAt: start + mins * MIN, plannedMin: mins, pausedMs: 0, note: i === 0 ? 'Phone in the other room made the second half easy.' : undefined });
      const count = Math.max(1, Math.round(4.6 - 3.6 * p));
      for (let k = 0; k < count; k++) {
        const at = start + ((k + 0.3 + rand() * 0.5) / count) * mins * MIN;
        events.push(make(activityId, at, p, { sessionId: `s${d}` }));
      }
    });
    return { events, sessions };
  };

  const { sessions, events: past } = build(1);

  const elapsed = Math.max(now - today, 10 * MIN);
  // Keep today's records inside waking hours, whatever time the app is opened.
  const span = Math.min(8 * HOUR, Math.max(elapsed - 6.5 * HOUR, Math.min(elapsed, 30 * MIN)));
  const at = (back: number) => now - back * (span / (8 * HOUR));
  const todays: UrgeEvent[] = [
    { id: 't1', activityId: 'phone', at: at(8 * HOUR), resisted: true, intensity: 1, strategy: 'Back to the task', triggers: [] },
    { id: 't2', activityId: 'social', at: at(5.5 * HOUR), resisted: true, intensity: 2, triggers: ['Bored'] },
    { id: 't3', activityId: 'phone', at: at(4 * HOUR), resisted: false, intensity: 3, triggers: ['Notification'], note: 'A message came in and I read the whole thread.' },
    { id: 't4', activityId: 'youtube', at: at(2.2 * HOUR), resisted: true, intensity: 3, strategy: 'Wait five minutes', triggers: [] },
    { id: 't5', activityId: 'phone', at: at(38 * MIN), resisted: true, intensity: 2, strategy: 'Phone out of reach', triggers: [] },
  ];

  // Days with nothing recorded were mostly quiet, and the person said so. Now and then they didn't.
  const busy = new Set(past.map((e) => startOfDay(e.at)));
  const checkins: Checkin[] = [];
  let empty = 0;
  for (let d = SPAN; d >= 2; d--) {
    const day = addDays(today, -d);
    if (!busy.has(day) && ++empty % 9 !== 0) checkins.push({ day, kind: 'quiet' });
  }

  const entry = (d: number, e: Omit<JournalEntry, 'id' | 'at'>): JournalEntry => ({ id: `j${d}`, at: addDays(today, -d) + 21.4 * HOUR, ...e });
  const journal: JournalEntry[] = [
    entry(1, { mood: 4, doing: 'Revising for the statistics paper', trigger: 'Got stuck on a proof and my hand went to my phone before I noticed.', helped: 'Putting it on the shelf by the door', hard: 'Group chat was busy', free: 'Noticing it early was the whole thing. Once I saw the reach, it was almost funny.' }),
    entry(2, { mood: 3, doing: 'Work, then dinner late', trigger: 'Tired and wanting something to happen', helped: '', hard: 'No plan for the evening', free: 'Gave in to snacks around eleven. Still resisted three times before that.' }),
    entry(5, { mood: 5, doing: 'Library all morning', trigger: '', helped: 'Being around people who were working', hard: '', free: 'Quietest head I’ve had in weeks.' }),
    entry(9, { mood: 2, doing: 'Deadline day', trigger: 'Stress. Every pause turned into scrolling.', helped: 'A ten minute walk', hard: 'Sleeping badly', free: '' }),
    entry(16, { mood: 4, doing: 'Reading before bed', trigger: 'Wanted to check one thing', helped: 'Charging the phone in the kitchen', hard: '', free: 'Twenty pages.' }),
  ];

  const activities = ACTIVITY_PRESETS.map((a) => ({ ...a, paused: a.id === 'shopping', reward: a.id === 'snacks' ? { title: 'A proper bakery breakfast', at: 30 } : undefined }));
  const base = blankData('Sam');
  const data: AppData = {
    ...base,
    onboarded: true,
    activities, selectedActivityId: 'phone', sessions, journal, checkins,
    events: [...past, ...todays].sort((a, b) => a.at - b.at),
    rewards: [
      { id: 'r1', title: 'Good headphones', target: 100 },
      { id: 'r2', title: 'A weekend by the sea', target: 250 },
      { id: 'r0', title: 'New notebook', target: 50, claimedAt: now - 16 * DAY },
    ],
    reflections: [{ at: now - 7 * DAY, text: 'Mornings are easier than I assumed. Protect them.' }],
    // Mornings and the afternoon are planned; late evening, the hardest stretch, is left open for the suggestion to find.
    plans: [
      { id: 'p1', kind: 'Studying', activityId: 'youtube', time: '09:00', minutes: 60, days: [true, true, true, true, true, false, false], strategy: 'Phone out of reach', nudge: false },
      { id: 'p2', kind: 'Reading', activityId: 'phone', time: '16:30', minutes: 25, days: [true, true, true, true, true, true, true], nudge: false },
    ],
    settings: { ...base.settings, soundByKind: { Studying: 'rain', 'Winding down': 'tone' } },
  };
  // The sample starts with its stages already acknowledged, so opening it doesn't fire a celebration.
  const seen: Record<string, JourneyStage> = {};
  for (const j of readAll(data, now)) seen[j.activityId] = j.stage;
  return { ...data, journeySeen: seen };
}
