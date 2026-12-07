import { DAY, addDays, startOfDay, startOfWeek } from '../lib/time';
import { POINTS } from '../lib/temper';
import type { AppData, Session, UrgeEvent } from './types';

export function totals(events: UrgeEvent[]) {
  const urges = events.length;
  const resisted = events.filter((e) => e.resisted).length;
  return { urges, resisted, gaveIn: urges - resisted, rate: urges ? Math.round((resisted / urges) * 100) : null };
}

export const between = (events: UrgeEvent[], from: number, to: number) => events.filter((e) => e.at >= from && e.at < to);
export const onDay = (events: UrgeEvent[], t: number) => between(events, startOfDay(t), addDays(startOfDay(t), 1));
export const today = (events: UrgeEvent[]) => onDay(events, Date.now());
export const forActivity = (events: UrgeEvent[], id: string) => events.filter((e) => e.activityId === id);

export function lastDays(events: UrgeEvent[], n: number) {
  const end = startOfDay(Date.now());
  return Array.from({ length: n }, (_, i) => {
    const day = addDays(end, i - n + 1);
    return { day, ...totals(onDay(events, day)) };
  });
}

export function week(events: UrgeEvent[], weeksBack = 0) {
  const from = addDays(startOfWeek(Date.now()), -7 * weeksBack);
  return between(events, from, addDays(from, 7));
}

/** The seven days ending today, and the seven before: a fair comparison on any weekday. */
export function rollingWeek(events: UrgeEvent[], back = 0) {
  const to = addDays(startOfDay(Date.now()), 1 - 7 * back);
  return between(events, addDays(to, -7), to);
}

export function byHour(events: UrgeEvent[]) {
  const hours = Array.from({ length: 24 }, () => 0);
  events.forEach((e) => hours[new Date(e.at).getHours()]++);
  return hours;
}

export const PERIODS = [
  { name: 'Early morning', from: 5, to: 9 },
  { name: 'Late morning', from: 9, to: 12 },
  { name: 'Afternoon', from: 12, to: 17 },
  { name: 'Evening', from: 17, to: 21 },
  { name: 'Late evening', from: 21, to: 24 },
  { name: 'Night', from: 0, to: 5 },
];

export function periods(events: UrgeEvent[]) {
  const hours = byHour(events);
  return PERIODS.map((p) => ({ ...p, count: hours.slice(p.from, p.to).reduce((a, b) => a + b, 0) }));
}

export function ranked(values: (string | undefined)[]) {
  const counts = new Map<string, number>();
  values.forEach((v) => v && counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

export const topTriggers = (events: UrgeEvent[]) => ranked(events.flatMap((e) => e.triggers));
export const topStrategies = (events: UrgeEvent[]) => ranked(events.filter((e) => e.resisted).map((e) => e.strategy));
export const trackedDays = (events: UrgeEvent[]) => new Set(events.map((e) => startOfDay(e.at))).size;
export const points = (events: UrgeEvent[]) => events.reduce((sum, e) => sum + (e.resisted ? POINTS(e.intensity) : 0), 0);

export const STAGES = [
  { name: 'Straw', at: 0, color: '#dfc06c' },
  { name: 'Bronze', at: 400, color: '#bd7c45' },
  { name: 'Plum', at: 1000, color: '#835684' },
  { name: 'Peacock', at: 2000, color: '#3c5a98' },
  { name: 'Cornflower', at: 3500, color: '#7fadc4' },
  { name: 'Quenched steel', at: 5500, color: '#8e9da3' },
];

export function stage(pts: number) {
  const index = STAGES.reduce((acc, s, i) => (pts >= s.at ? i : acc), 0);
  const next = STAGES[index + 1];
  const current = STAGES[index];
  return { index, current, next, progress: next ? (pts - current.at) / (next.at - current.at) : 1 };
}

export interface Achievement { id: string; title: string; detail: string; have: number; need: number; mark: string }

export function achievements(data: AppData): Achievement[] {
  const t = totals(data.events);
  const days = trackedDays(data.events);
  const strong = data.events.filter((e) => e.resisted && e.intensity === 4).length;
  const done = data.sessions.filter((s) => s.endedAt).length;
  const a = (id: string, title: string, detail: string, have: number, need: number, mark: string) => ({ id, title, detail, have: Math.min(have, need), need, mark });
  return [
    a('first', 'First ring', 'Resist one urge and record it.', t.resisted, 1, '1'),
    a('ten', 'Ten', 'Ten urges resisted.', t.resisted, 10, '10'),
    a('fifty', 'Fifty', 'Fifty urges resisted.', t.resisted, 50, '50'),
    a('hundred', 'A hundred', 'A hundred urges resisted.', t.resisted, 100, '100'),
    a('days', 'Seven days', 'Record on seven different days. They need not be in a row.', days, 7, '7d'),
    a('honest', 'Straight with yourself', 'Record a time you gave in.', t.gaveIn, 1, '≈'),
    a('hard', 'The heavy ones', 'Resist ten very strong urges.', strong, 10, 'IV'),
    a('sessions', 'Held the hour', 'Finish ten sessions.', done, 10, 'S'),
    a('pages', 'Pages', 'Write ten journal pages.', data.journal.length, 10, '¶'),
    a('quarter', 'Two hundred and fifty', 'Long work, quietly done.', t.resisted, 250, '250'),
  ];
}

/** Everything currently earned, so newly crossed milestones can be found by comparing two states. */
export function unlockedIds(data: AppData): string[] {
  const resisted = totals(data.events).resisted;
  return [
    ...achievements(data).filter((a) => a.have >= a.need).map((a) => a.id),
    ...data.rewards.filter((r) => !r.claimedAt && resisted >= r.target).map((r) => `reward:${r.id}`),
    `stage:${stage(points(data.events)).index}`,
  ];
}

export function newlyUnlocked(before: AppData, after: AppData) {
  const had = new Set(unlockedIds(before));
  return unlockedIds(after).filter((id) => !had.has(id) && id !== 'stage:0');
}

/** What a session earned, worked out from the record so it survives the app being closed mid-session. */
export function earnedBySession(data: AppData, id: string, endedAt = Date.now()) {
  const before = { ...data, events: data.events.filter((e) => e.sessionId !== id), sessions: data.sessions.map((s) => (s.id === id ? { ...s, endedAt: undefined } : s)) };
  const after = { ...data, sessions: data.sessions.map((s) => (s.id === id ? { ...s, endedAt: s.endedAt ?? endedAt } : s)) };
  return newlyUnlocked(before, after);
}

export function records(data: AppData) {
  const byDay = new Map<number, number>();
  data.events.filter((e) => e.resisted).forEach((e) => byDay.set(startOfDay(e.at), (byDay.get(startOfDay(e.at)) ?? 0) + 1));
  const bestDay = [...byDay].sort((a, b) => b[1] - a[1])[0];
  const longest = data.sessions.filter((s) => s.endedAt).sort((a, b) => sessionMs(b) - sessionMs(a))[0];
  return { bestDay, longest, days: byDay.size };
}

export function sessionMs(s: Session, now = Date.now()) {
  const end = s.endedAt ?? s.pausedAt ?? now;
  return Math.max(0, end - s.startedAt - s.pausedMs);
}

export const activeSession = (data: AppData) => data.sessions.find((s) => !s.endedAt);
export const sessionEvents = (data: AppData, id: string) => data.events.filter((e) => e.sessionId === id);
export const activityName = (data: AppData, id: string) => data.activities.find((a) => a.id === id)?.name ?? 'Removed activity';
export const liveActivities = (data: AppData) => data.activities.filter((a) => !a.deleted);
/** Tracked day to day: not paused, and not let to rest. */
export const trackable = (data: AppData) => liveActivities(data).filter((a) => !a.paused && !a.settledAt);

export function insights(data: AppData) {
  const { events } = data;
  const out: { title: string; body: string }[] = [];
  const peak = [...periods(events)].sort((a, b) => b.count - a.count)[0];
  if (peak?.count) {
    out.push({ title: `${peak.name} is your hardest stretch`, body: `${Math.round((peak.count / events.length) * 100)}% of your urges arrive between ${String(peak.from).padStart(2, '0')}:00 and ${String(peak.to % 24).padStart(2, '0')}:00.` });
  }
  const studyIds = new Set(data.sessions.filter((s) => s.kind === 'Studying').map((s) => s.id));
  const inStudy = ranked(events.filter((e) => e.sessionId && studyIds.has(e.sessionId)).map((e) => e.activityId))[0];
  if (inStudy) out.push({ title: `${activityName(data, inStudy.name)} follows you into study`, body: `It accounts for ${inStudy.count} of the urges recorded during study sessions, more than anything else.` });
  const now = totals(rollingWeek(events)).resisted;
  const before = totals(rollingWeek(events, 1)).resisted;
  if (before) out.push(now >= before
    ? { title: 'More held this week', body: `${now} resisted in the last seven days, compared with ${before} in the seven before.` }
    : { title: 'A quieter record this week', body: `${now} resisted in the last seven days, compared with ${before} before. Fewer urges, or fewer recorded? Only you know.` });
  const help = topStrategies(events)[0];
  if (help) out.push({ title: `“${help.name}” works for you`, body: `You named it on ${help.count} resisted urges, more than any other strategy.` });
  return out;
}

export const MIN_FOR_PATTERNS = 10;
export const sinceFirst = (events: UrgeEvent[]) => (events.length ? Math.ceil((Date.now() - startOfDay(events[0].at)) / DAY) : 0);
