import type { Activity, AppData, Checkin, JournalEntry, PlannedBlock, Reward, Session, UrgeEvent } from '../state/types';
import type { Value } from './db';

type Row = Record<string, Value>;

export interface Table<T = never> {
  name: string;
  key: string;
  order: string;
  items: (data: AppData) => T[];
  toRow: (item: T) => Row;
  fromRow: (row: Row) => T;
}

const opt = <T,>(v: Value) => (v === null ? undefined : (v as T));
const flag = (v: boolean | undefined) => (v ? 1 : 0);
const json = (v: unknown) => (v === undefined ? null : JSON.stringify(v));

/** Absent optional fields stay absent, so a loaded record equals the one that was saved. */
const compact = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, v]) => v !== undefined)) as T;

const activities: Table<Activity> = {
  name: 'activities', key: 'id', order: 'rowid', items: (d) => d.activities,
  toRow: (a) => ({ id: a.id, name: a.name, description: a.description, category: a.category, goal: a.goal, schedule: json(a.schedule), reward_title: a.reward?.title ?? null, reward_at: a.reward?.at ?? null, paused: flag(a.paused), deleted: flag(a.deleted), natural_per_day: a.naturalPerDay ?? null, settled_at: a.settledAt ?? null }),
  fromRow: (r) => compact<Activity>({ id: r.id as string, name: r.name as string, description: r.description as string, category: r.category as Activity['category'], goal: r.goal as string, schedule: r.schedule === null ? undefined : JSON.parse(r.schedule as string), reward: r.reward_title === null ? undefined : { title: r.reward_title as string, at: r.reward_at as number }, paused: !!r.paused, deleted: r.deleted ? true : undefined, naturalPerDay: opt(r.natural_per_day), settledAt: opt(r.settled_at) }),
};

const events: Table<UrgeEvent> = {
  name: 'events', key: 'id', order: 'at, rowid', items: (d) => d.events,
  toRow: (e) => ({ id: e.id, activity_id: e.activityId, at: Math.round(e.at), resisted: flag(e.resisted), intensity: e.intensity ?? null, note: e.note ?? null, triggers: JSON.stringify(e.triggers), strategy: e.strategy ?? null, session_id: e.sessionId ?? null, added_later: flag(e.addedLater) }),
  fromRow: (r) => compact<UrgeEvent>({ id: r.id as string, activityId: r.activity_id as string, at: r.at as number, resisted: !!r.resisted, intensity: opt(r.intensity), note: opt(r.note), triggers: JSON.parse(r.triggers as string), strategy: opt(r.strategy), sessionId: opt(r.session_id), addedLater: r.added_later ? true : undefined }),
};

const sessions: Table<Session> = {
  name: 'sessions', key: 'id', order: 'started_at, rowid', items: (d) => d.sessions,
  toRow: (s) => ({ id: s.id, kind: s.kind, activity_id: s.activityId, started_at: Math.round(s.startedAt), ended_at: s.endedAt ?? null, planned_min: s.plannedMin ?? null, paused_ms: Math.round(s.pausedMs), paused_at: s.pausedAt ?? null, note: s.note ?? null }),
  fromRow: (r) => compact<Session>({ id: r.id as string, kind: r.kind as Session['kind'], activityId: r.activity_id as string, startedAt: r.started_at as number, endedAt: opt(r.ended_at), plannedMin: opt(r.planned_min), pausedMs: r.paused_ms as number, pausedAt: opt(r.paused_at), note: opt(r.note) }),
};

const journal: Table<JournalEntry> = {
  name: 'journal', key: 'id', order: 'at DESC', items: (d) => d.journal,
  toRow: (j) => ({ id: j.id, at: Math.round(j.at), mood: j.mood ?? null, doing: j.doing, trigger_text: j.trigger, helped: j.helped, hard: j.hard, free: j.free }),
  fromRow: (r) => compact<JournalEntry>({ id: r.id as string, at: r.at as number, mood: opt(r.mood), doing: r.doing as string, trigger: r.trigger_text as string, helped: r.helped as string, hard: r.hard as string, free: r.free as string }),
};

const rewards: Table<Reward> = {
  name: 'rewards', key: 'id', order: 'rowid', items: (d) => d.rewards,
  toRow: (w) => ({ id: w.id, title: w.title, target: w.target, claimed_at: w.claimedAt ?? null }),
  fromRow: (r) => compact<Reward>({ id: r.id as string, title: r.title as string, target: r.target as number, claimedAt: opt(r.claimed_at) }),
};

const reflections: Table<AppData['reflections'][number]> = {
  name: 'reflections', key: 'at', order: 'at DESC', items: (d) => d.reflections,
  toRow: (f) => ({ at: Math.round(f.at), text: f.text }),
  fromRow: (r) => ({ at: r.at as number, text: r.text as string }),
};

const checkins: Table<Checkin> = {
  name: 'checkins', key: 'day', order: 'day', items: (d) => d.checkins,
  toRow: (c) => ({ day: Math.round(c.day), kind: c.kind }),
  fromRow: (r) => ({ day: r.day as number, kind: r.kind as Checkin['kind'] }),
};

const plans: Table<PlannedBlock> = {
  name: 'plans', key: 'id', order: 'rowid', items: (d) => d.plans,
  toRow: (p) => ({ id: p.id, kind: p.kind, activity_id: p.activityId, time: p.time, minutes: p.minutes, days: JSON.stringify(p.days), on_date: p.onDate ?? null, strategy: p.strategy ?? null, nudge: flag(p.nudge) }),
  fromRow: (r) => compact<PlannedBlock>({ id: r.id as string, kind: r.kind as PlannedBlock['kind'], activityId: r.activity_id as string, time: r.time as string, minutes: r.minutes as number, days: JSON.parse(r.days as string), onDate: opt(r.on_date), strategy: opt(r.strategy), nudge: !!r.nudge }),
};

export const TABLES = { activities, events, sessions, journal, rewards, reflections, checkins, plans };
