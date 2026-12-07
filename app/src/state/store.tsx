import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import { MIN, uid } from '../lib/time';
import type { Activity, AppData, Checkin, JournalEntry, JourneyStage, PlannedBlock, Reward, Session, Settings, UrgeEvent } from './types';

export type Action =
  | { type: 'load'; data: AppData }
  | { type: 'event/add'; event: UrgeEvent }
  | { type: 'event/update'; id: string; patch: Partial<UrgeEvent> }
  | { type: 'event/delete'; id: string }
  | { type: 'activity/save'; activity: Activity }
  | { type: 'activity/select'; id: string }
  | { type: 'session/start'; session: Omit<Session, 'id' | 'startedAt' | 'pausedMs'> }
  | { type: 'session/toggle' }
  | { type: 'session/end' }
  | { type: 'session/skip'; minutes: number }
  | { type: 'session/note'; id: string; note: string }
  | { type: 'journal/save'; entry: JournalEntry }
  | { type: 'journal/delete'; id: string }
  | { type: 'reward/save'; reward: Reward }
  | { type: 'reward/delete'; id: string }
  | { type: 'strategies'; list: string[] }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'name'; name: string }
  | { type: 'reflect'; text: string }
  | { type: 'checkin/set'; checkin: Checkin }
  | { type: 'checkin/clear'; day: number }
  | { type: 'plan/save'; plan: PlannedBlock }
  | { type: 'plan/delete'; id: string }
  | { type: 'journey/seen'; id: string; stage: JourneyStage };

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

const upsertBy = <T,>(list: T[], item: T, key: (x: T) => unknown) =>
  list.some((x) => key(x) === key(item)) ? list.map((x) => (key(x) === key(item) ? item : x)) : [...list, item];

const mapActive = (data: AppData, fn: (s: Session) => Session): AppData => ({ ...data, sessions: data.sessions.map((s) => (s.endedAt ? s : fn(s))) });

function reducer(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'load': return action.data;
    case 'event/add': return { ...data, events: [...data.events, action.event].sort((a, b) => a.at - b.at) };
    case 'event/update': return { ...data, events: data.events.map((e) => (e.id === action.id ? { ...e, ...action.patch } : e)).sort((a, b) => a.at - b.at) };
    case 'event/delete': return { ...data, events: data.events.filter((e) => e.id !== action.id) };
    case 'activity/save': {
      const activities = upsert(data.activities, action.activity);
      const usable = activities.filter((a) => !a.paused && !a.deleted && !a.settledAt);
      const keep = usable.some((a) => a.id === data.selectedActivityId);
      return { ...data, activities, selectedActivityId: keep ? data.selectedActivityId : usable[0]?.id ?? '' };
    }
    case 'activity/select': return { ...data, selectedActivityId: action.id };
    case 'session/start': return { ...data, sessions: [...data.sessions, { ...action.session, id: uid(), startedAt: Date.now(), pausedMs: 0 }] };
    case 'session/toggle': return mapActive(data, (s) => s.pausedAt
      ? { ...s, pausedAt: undefined, pausedMs: s.pausedMs + (Date.now() - s.pausedAt) }
      : { ...s, pausedAt: Date.now() });
    case 'session/end': return mapActive(data, (s) => ({ ...s, endedAt: s.pausedAt ?? Date.now(), pausedAt: undefined }));
    case 'session/skip': return mapActive(data, (s) => ({ ...s, startedAt: s.startedAt - action.minutes * MIN }));
    case 'session/note': return { ...data, sessions: data.sessions.map((s) => (s.id === action.id ? { ...s, note: action.note } : s)) };
    case 'journal/save': return { ...data, journal: upsert(data.journal, action.entry).sort((a, b) => b.at - a.at) };
    case 'journal/delete': return { ...data, journal: data.journal.filter((j) => j.id !== action.id) };
    case 'reward/save': return { ...data, rewards: upsert(data.rewards, action.reward) };
    case 'reward/delete': return { ...data, rewards: data.rewards.filter((r) => r.id !== action.id) };
    case 'strategies': return { ...data, strategies: action.list };
    case 'settings': return { ...data, settings: { ...data.settings, ...action.patch } };
    case 'name': return { ...data, name: action.name };
    case 'checkin/set': return { ...data, checkins: upsertBy(data.checkins, action.checkin, (c) => c.day) };
    case 'checkin/clear': return { ...data, checkins: data.checkins.filter((c) => c.day !== action.day) };
    case 'plan/save': return { ...data, plans: upsert(data.plans, action.plan) };
    case 'plan/delete': return { ...data, plans: data.plans.filter((p) => p.id !== action.id) };
    case 'journey/seen': return { ...data, journeySeen: { ...data.journeySeen, [action.id]: action.stage } };
    case 'reflect': return { ...data, reflections: [{ at: Date.now(), text: action.text }, ...data.reflections] };
  }
}

const Ctx = createContext<{ data: AppData; dispatch: Dispatch<Action> } | null>(null);

interface Props { initial: AppData; persist: (data: AppData) => void; children: ReactNode }

/** State lives in memory; every change is handed to `persist`, which writes only what differs. */
export function StoreProvider({ initial, persist, children }: Props) {
  const [data, dispatch] = useReducer(reducer, initial);
  useEffect(() => persist(data), [data, persist]);
  return <Ctx.Provider value={{ data, dispatch }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const value = useContext(Ctx);
  if (!value) throw new Error('useStore outside StoreProvider');
  return value;
}
