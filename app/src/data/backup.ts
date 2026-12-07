import { DEFAULT_SETTINGS } from '../state/defaults';
import type { Activity, AppData, Checkin, JournalEntry, JourneyStage, PlannedBlock, Reward, Session, Settings, SoundId, UrgeEvent } from '../state/types';
import { bool, dictionary, fallback, Invalid, list, num, oneOf, optional, shape, text, type Check } from './validate';

const FORMAT = 'mettle-backup';
const VERSION = 1;
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

const activity = shape<Activity>({
  id: text, name: text, description: text, category: oneOf('Digital', 'Study', 'Work', 'Health', 'Money', 'Other'), goal: text,
  schedule: optional(shape<NonNullable<Activity['schedule']>>({ days: list(bool), from: text, to: text })),
  reward: optional(shape<NonNullable<Activity['reward']>>({ title: text, at: num })),
  paused: bool, deleted: optional(bool), naturalPerDay: optional(num), settledAt: optional(num),
});

const event = shape<UrgeEvent>({
  id: text, activityId: text, at: num, resisted: bool, intensity: optional(oneOf(1, 2, 3, 4)), note: optional(text),
  triggers: list(text), strategy: optional(text), sessionId: optional(text), addedLater: optional(bool),
});

const session = shape<Session>({
  id: text, kind: oneOf('Studying', 'Working', 'Reading', 'Exercising', 'Winding down'), activityId: text, startedAt: num,
  endedAt: optional(num), plannedMin: optional(num), pausedMs: num, pausedAt: optional(num), note: optional(text),
});

const entry = shape<JournalEntry>({ id: text, at: num, mood: optional(oneOf(1, 2, 3, 4, 5)), doing: text, trigger: text, helped: text, hard: text, free: text });
const reward = shape<Reward>({ id: text, title: text, target: num, claimedAt: optional(num) });

const settings: Check<Settings> = (v, p) => shape<Settings>({
  theme: oneOf('auto', 'day', 'night'), sound: bool, haptics: bool, textSize: oneOf('standard', 'large'),
  eveningReminder: bool, eveningTime: text, weeklyReview: bool, sessionNudge: bool, quickNotification: bool, quietFrom: text, quietTo: text,
  soundByKind: dictionary(oneOf<SoundId>('rain', 'tide', 'wind', 'room', 'tone')) as Check<Settings['soundByKind']>, soundVolume: num,
})({ ...DEFAULT_SETTINGS, ...(v as object) }, p);

const checkin = shape<Checkin>({ day: num, kind: oneOf('quiet', 'unrecorded') });
const plan = shape<PlannedBlock>({
  id: text, kind: oneOf('Studying', 'Working', 'Reading', 'Exercising', 'Winding down'), activityId: text, time: text, minutes: num,
  days: list(bool), onDate: optional(num), strategy: optional(text), nudge: bool,
});

const data = shape<Omit<AppData, 'onboarded'>>({
  name: text, activities: list(activity), events: list(event), sessions: list(session), journal: list(entry), rewards: list(reward),
  strategies: list(text), settings, selectedActivityId: text, reflections: list(shape<AppData['reflections'][number]>({ at: num, text })),
  checkins: fallback(list(checkin), []), plans: fallback(list(plan), []),
  journeySeen: fallback(dictionary(oneOf<JourneyStage>('forging', 'refinement', 'equilibrium')), {}),
});

export function toBackup(records: AppData, now = Date.now()): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, exportedAt: new Date(now).toISOString(), data: records }, null, 2);
}

/** Reads a backup file, or throws an Invalid error whose message can be shown to the person. */
export function parseBackup(file: string): { data: AppData; exportedAt: string } {
  if (file.length > MAX_BACKUP_BYTES) throw new Invalid('That file is too large to be a Mettle backup.');
  let raw: { format?: unknown; version?: unknown; exportedAt?: unknown; data?: unknown };
  try {
    raw = JSON.parse(file);
  } catch {
    throw new Invalid('That file isn’t a Mettle backup. Choose the .json file you saved from here.');
  }
  if (raw?.format !== FORMAT) throw new Invalid('That file isn’t a Mettle backup. Choose the .json file you saved from here.');
  if (raw.version !== VERSION) throw new Invalid('This backup came from a newer version of Mettle. Update the app, then restore it.');
  try {
    return { data: { ...data(raw.data, 'backup'), onboarded: true }, exportedAt: text(raw.exportedAt, 'exportedAt') };
  } catch (error) {
    throw new Invalid(`This backup is damaged, so nothing was changed. (${(error as Error).message}.)`);
  }
}
