import { DAY, HOUR, MIN, addDays, startOfDay } from '../lib/time';
import { seeded } from '../lib/rng';
import type { Activity, AppData, Intensity, JournalEntry, Session, SessionKind, UrgeEvent } from './types';

export const TRIGGERS = ['Bored', 'Tired', 'Long study stretch', 'Alone', 'Notification', 'Stressed'];

export const DEFAULT_STRATEGIES = [
  'Wait five minutes',
  'Take a short walk',
  'Back to the task',
  'Phone out of reach',
  'Three slow breaths',
];

export const ACTIVITY_PRESETS: Omit<Activity, 'paused'>[] = [
  { id: 'phone', name: 'Phone checking', category: 'Digital', description: 'Picking it up for no particular reason.', goal: 'Keep study hours phone-free', schedule: { days: [true, true, true, true, true, false, false], from: '08:30', to: '21:30' } },
  { id: 'social', name: 'Social media', category: 'Digital', description: 'Opening feeds on reflex.', goal: 'Open it on purpose, not by habit' },
  { id: 'youtube', name: 'YouTube while studying', category: 'Study', description: '“One video” in the middle of work.', goal: 'Finish the block before watching' },
  { id: 'snacks', name: 'Late-night snacking', category: 'Health', description: 'Eating after ten when I’m not hungry.', goal: 'Water first, then decide', schedule: { days: [true, true, true, true, true, true, true], from: '22:00', to: '00:00' } },
  { id: 'later', name: 'Putting it off', category: 'Work', description: 'Delaying the task I know matters.', goal: 'Start for just five minutes' },
  { id: 'shopping', name: 'Impulse buying', category: 'Money', description: 'Buying something I didn’t plan to.', goal: 'Wait a night before paying' },
];

const defaultSettings: AppData['settings'] = {
  theme: 'auto', sound: true, haptics: true, textSize: 'standard',
  eveningReminder: true, eveningTime: '21:30', weeklyReview: true, sessionNudge: false,
  quietFrom: '22:30', quietTo: '07:30',
};

export function blankData(name = '', activityIds: string[] = [], strategies = DEFAULT_STRATEGIES): AppData {
  const activities = ACTIVITY_PRESETS.filter((a) => activityIds.includes(a.id)).map((a) => ({ ...a, paused: false }));
  return {
    name, activities, strategies, events: [], sessions: [], journal: [], rewards: [], reflections: [],
    settings: { ...defaultSettings }, selectedActivityId: activities[0]?.id ?? '',
  };
}

const WEIGHTS: [string, number][] = [['phone', 0.42], ['social', 0.22], ['youtube', 0.15], ['snacks', 0.13], ['later', 0.08]];
const HOURS = [9, 9, 10, 11, 11, 14, 15, 16, 18, 20, 21, 21, 22, 22, 22, 23];

export function sampleData(now = Date.now()): AppData {
  const rand = seeded(1207);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  const activity = () => {
    let r = rand();
    return WEIGHTS.find(([, w]) => (r -= w) <= 0)?.[0] ?? 'phone';
  };
  const triggersFor = (id: string, hour: number) => {
    const pool = id === 'snacks' ? ['Tired', 'Stressed', 'Alone', 'Bored']
      : id === 'youtube' ? ['Long study stretch', 'Bored', 'Tired']
      : id === 'later' ? ['Stressed', 'Tired']
      : hour >= 21 ? ['Tired', 'Alone', 'Bored'] : ['Notification', 'Bored', 'Long study stretch'];
    return rand() < 0.75 ? [pick(pool)] : [];
  };
  const make = (activityId: string, at: number, resisted: boolean, extra: Partial<UrgeEvent> = {}): UrgeEvent => {
    const hour = new Date(at).getHours();
    const heavy = hour >= 21 ? 1 : 0;
    const intensity = rand() < 0.82 ? (Math.min(4, 1 + Math.floor(rand() * 3) + heavy) as Intensity) : undefined;
    return {
      id: `e${Math.floor(rand() * 1e9).toString(36)}`, activityId, at, resisted, intensity,
      triggers: triggersFor(activityId, hour),
      strategy: resisted && rand() < 0.62 ? pick(['Phone out of reach', 'Phone out of reach', 'Back to the task', 'Wait five minutes', 'Three slow breaths', 'Take a short walk']) : undefined,
      ...extra,
    };
  };

  const today = startOfDay(now);
  const elapsed = Math.max(now - today, 10 * MIN);
  // Keep today's records inside waking hours, whatever time the prototype is opened.
  const span = Math.min(8 * HOUR, Math.max(elapsed - 6.5 * HOUR, Math.min(elapsed, 30 * MIN)));
  const at = (back: number) => now - back * (span / (8 * HOUR));
  const todays: UrgeEvent[] = [
    make('phone', at(8 * HOUR), true, { intensity: 1, strategy: 'Back to the task' }),
    make('social', at(5.5 * HOUR), true, { intensity: 2, triggers: ['Bored'] }),
    make('phone', at(4 * HOUR), false, { intensity: 3, triggers: ['Notification'], note: 'A message came in and I read the whole thread.' }),
    make('youtube', at(2.2 * HOUR), true, { intensity: 3, strategy: 'Wait five minutes' }),
    make('phone', at(38 * MIN), true, { intensity: 2, strategy: 'Phone out of reach' }),
  ];

  // Past 41 days: exactly 93 resisted, so lifetime sits at 97, just short of a hundred.
  const past: UrgeEvent[] = [];
  const sessions: Session[] = [];
  const kinds: SessionKind[] = ['Studying', 'Studying', 'Working', 'Reading', 'Studying', 'Winding down'];
  const quiet = new Set([6, 13, 19, 20, 27, 33, 34, 38]);
  const days = Array.from({ length: 41 }, (_, i) => i + 1).filter((d) => !quiet.has(d));
  const when = (d: number, hour: number) => addDays(today, -d) + hour * HOUR + Math.floor(rand() * 59) * MIN;

  [1, 2, 4, 5, 8, 10, 12, 15, 18, 22, 25, 31].forEach((d, i) => {
    const kind = kinds[i % kinds.length];
    const start = addDays(today, -d) + (kind === 'Winding down' ? 21.75 : 8.5 + (i % 3) * 5) * HOUR;
    const mins = [60, 52, 45, 25, 75, 30][i % 6];
    sessions.push({ id: `s${d}`, kind, activityId: kind === 'Winding down' ? 'phone' : 'youtube', startedAt: start, endedAt: start + mins * MIN, plannedMin: mins, pausedMs: 0, note: i === 0 ? 'Phone in the other room made the second half easy.' : undefined });
  });

  let resisted = 0;
  sessions.forEach((s) => {
    const n = 2 + Math.floor(rand() * 4);
    for (let i = 0; i < n; i++) {
      const t = s.startedAt + ((i + 0.3 + rand() * 0.5) / n) * (s.endedAt! - s.startedAt);
      const ok = rand() < 0.84;
      past.push(make(rand() < 0.65 ? 'phone' : s.activityId, t, ok, { sessionId: s.id }));
      if (ok) resisted++;
    }
  });
  for (let i = 0; resisted < 93; i++) {
    // The last week gets a little more attention than the one before it.
    const d = i % 9 === 0 ? 1 + Math.floor(rand() * 6) : pick(days);
    past.push(make(activity(), when(d, pick(HOURS)), true));
    resisted++;
  }
  for (let i = 0; i < 19; i++) past.push(make(activity(), when(pick(days), pick([15, 21, 22, 22, 23])), false));

  const entry = (d: number, e: Omit<JournalEntry, 'id' | 'at'>): JournalEntry => ({ id: `j${d}`, at: addDays(today, -d) + 21.4 * HOUR, ...e });
  const journal: JournalEntry[] = [
    entry(1, { mood: 4, doing: 'Revising for the statistics paper', trigger: 'Got stuck on a proof and my hand went to my phone before I noticed.', helped: 'Putting it on the shelf by the door', hard: 'Group chat was busy', free: 'Noticing it early was the whole thing. Once I saw the reach, it was almost funny.' }),
    entry(2, { mood: 3, doing: 'Work, then dinner late', trigger: 'Tired and wanting something to happen', helped: '', hard: 'No plan for the evening', free: 'Gave in to snacks around eleven. Still resisted three times before that.' }),
    entry(5, { mood: 5, doing: 'Library all morning', trigger: '', helped: 'Being around people who were working', hard: '', free: 'Quietest head I’ve had in weeks.' }),
    entry(9, { mood: 2, doing: 'Deadline day', trigger: 'Stress. Every pause turned into scrolling.', helped: 'A ten minute walk', hard: 'Sleeping badly', free: '' }),
    entry(16, { mood: 4, doing: 'Reading before bed', trigger: 'Wanted to check one thing', helped: 'Charging the phone in the kitchen', hard: '', free: 'Twenty pages.' }),
  ];

  const activities = ACTIVITY_PRESETS.map((a) => ({ ...a, paused: a.id === 'shopping', reward: a.id === 'snacks' ? { title: 'A proper bakery breakfast', at: 30 } : undefined }));

  return {
    ...blankData('Sam'),
    activities, selectedActivityId: 'phone', sessions, journal,
    events: [...past, ...todays].sort((a, b) => a.at - b.at),
    rewards: [
      { id: 'r1', title: 'Good headphones', target: 100 },
      { id: 'r2', title: 'A weekend by the sea', target: 250 },
      { id: 'r0', title: 'New notebook', target: 50, claimedAt: now - 16 * DAY },
    ],
    reflections: [{ at: now - 7 * DAY, text: 'Mornings are easier than I assumed. Protect them.' }],
  };
}
