import { addDays, startOfDay, startOfWeek } from '../lib/time';
import { sessionMs } from '../state/selectors';
import type { Activity, AppData, JourneyStage, Session, UrgeEvent } from '../state/types';

/**
 * Where a habit stands, read against the person's own starting point rather than a fixed number.
 * Every threshold lives here so the rules can be tuned against real use (the plan's 30-day test).
 */
export const RULES = {
  baselineDays: 14, // observed days that set the starting point
  windowDays: 14, // the recent stretch compared with it
  minObserved: 10, // of those 14, days the person accounted for
  minBaselineUrges: 7, // below this there is nothing to measure against
  refineRatio: 0.7, // urges a day at most 70% of the starting point
  restRatio: 0.2, // ...and 20% for Equilibrium, unless the person set their own number
  intensityDrop: 0.25, // a fall in strong urges that can stand in for a fall in count
  lightShare: 0.7, // share of rated urges that were mild or moderate
  resistRate: 0.85,
  refineWeeks: 3, // consecutive weekly readings
  restWeeks: 4,
} as const;

export const STAGE_ORDER: JourneyStage[] = ['forging', 'refinement', 'equilibrium'];
export const rank = (s: JourneyStage) => STAGE_ORDER.indexOf(s);

interface Counts { urges: number; resisted: number; rated: number; light: number; strong: number }
export interface Stats { observed: number; urges: number; mean: number; resistRate: number | null; lightShare: number | null; strongShare: number | null; rated: number }

export interface Journey {
  activityId: string;
  stage: JourneyStage;
  reached: Partial<Record<JourneyStage, number>>;
  /** How the last two weeks compare: null until a stage has been reached. */
  drift: 'steady' | 'drifting' | 'unclear' | null;
  baselineDays: number; // of RULES.baselineDays
  baseline: Stats | null;
  recent: Stats;
  signal: boolean;
  then: UrgeEvent[];
  now: UrgeEvent[];
  inSessions: { then: number; now: number } | null;
  canRest: boolean;
}

/** Days the person was watching: any day with a record, plus days they marked quiet. */
export function observedDays(data: Pick<AppData, 'events' | 'checkins'>): Set<number> {
  const days = new Set<number>();
  for (const e of data.events) days.add(startOfDay(e.at));
  for (const c of data.checkins) if (c.kind === 'quiet') days.add(c.day);
  return days;
}

/** Whether to ask about yesterday: only once the person has begun, and only if the day is otherwise unaccounted for. */
export function needsYesterdayAnswer(data: Pick<AppData, 'events' | 'checkins'>, now = Date.now()): boolean {
  const yesterday = addDays(startOfDay(now), -1);
  if (observedDays(data).has(yesterday) || data.checkins.some((c) => c.day === yesterday)) return false;
  return (data.events.length > 0 && startOfDay(data.events[0].at) < yesterday) || data.checkins.some((c) => c.day < yesterday);
}

function tally(events: UrgeEvent[]) {
  const byDay = new Map<number, Counts>();
  for (const e of events) {
    const key = startOfDay(e.at);
    const c = byDay.get(key) ?? { urges: 0, resisted: 0, rated: 0, light: 0, strong: 0 };
    c.urges++;
    if (e.resisted) c.resisted++;
    if (e.intensity) { c.rated++; if (e.intensity <= 2) c.light++; else c.strong++; }
    byDay.set(key, c);
  }
  return byDay;
}

function stats(days: number[], byDay: Map<number, Counts>): Stats {
  const t: Counts = { urges: 0, resisted: 0, rated: 0, light: 0, strong: 0 };
  for (const d of days) {
    const c = byDay.get(d);
    if (!c) continue;
    t.urges += c.urges; t.resisted += c.resisted; t.rated += c.rated; t.light += c.light; t.strong += c.strong;
  }
  return {
    observed: days.length, urges: t.urges, rated: t.rated,
    mean: days.length ? t.urges / days.length : 0,
    resistRate: t.urges >= 3 ? t.resisted / t.urges : null,
    lightShare: t.rated >= 3 ? t.light / t.rated : null,
    strongShare: t.rated >= 3 ? t.strong / t.rated : null,
  };
}

const windowOf = (end: number, observed: Set<number>) => {
  const days: number[] = [];
  for (let i = RULES.windowDays - 1; i >= 0; i--) {
    const d = addDays(end, -i);
    if (observed.has(d)) days.push(d);
  }
  return days;
};

function refined(now: Stats, base: Stats, signal: boolean) {
  if (!signal) return false;
  if (now.mean <= RULES.refineRatio * base.mean) return true;
  // Fewer urges aren't the only way to improve: the same number, but far lighter.
  return base.strongShare !== null && now.strongShare !== null && base.rated >= 5 && now.rated >= 5
    && base.strongShare - now.strongShare >= RULES.intensityDrop && now.mean <= 1.1 * base.mean;
}

function rested(now: Stats, base: Stats, signal: boolean, activity: Activity) {
  if (!signal) return false;
  const target = activity.naturalPerDay ?? RULES.restRatio * base.mean;
  return now.mean <= target
    && (now.lightShare === null || now.lightShare >= RULES.lightShare)
    && (now.resistRate === null || now.resistRate >= RULES.resistRate);
}

/** Urges per hour of session time inside the given days. */
function sessionDensity(events: UrgeEvent[], sessions: Session[], days: Set<number>) {
  const inside = sessions.filter((s) => s.endedAt && days.has(startOfDay(s.startedAt)));
  const hours = inside.reduce((h, s) => h + sessionMs(s) / 3_600_000, 0);
  if (inside.length < 2 || hours < 1) return null;
  const ids = new Set(inside.map((s) => s.id));
  return events.filter((e) => e.sessionId && ids.has(e.sessionId)).length / hours;
}

export function readJourney(data: AppData, activity: Activity, now = Date.now()): Journey {
  const events = data.events.filter((e) => e.activityId === activity.id);
  const today = startOfDay(now);
  const observed = observedDays(data);
  const byDay = tally(events);
  const blank: Journey = {
    activityId: activity.id, stage: 'forging', reached: {}, drift: null, baselineDays: 0, baseline: null,
    recent: stats(windowOf(today, observed), byDay), signal: false, then: [], now: [], inSessions: null, canRest: false,
  };
  if (!events.length) return blank;

  const start = startOfDay(events[0].at);
  const baseDays: number[] = [];
  for (let d = start; d <= today && baseDays.length < RULES.baselineDays; d = addDays(d, 1)) if (observed.has(d)) baseDays.push(d);
  const recentDays = windowOf(today, observed);
  const recent = stats(recentDays, byDay);
  const baselineDays = baseDays.length;
  if (baselineDays < RULES.baselineDays) return { ...blank, baselineDays, recent };

  const baseline = stats(baseDays, byDay);
  const signal = baseline.urges >= RULES.minBaselineUrges;
  const baselineEnd = addDays(baseDays[baseDays.length - 1], 1);

  // Weekly readings, each over the fortnight ending on a Sunday, none overlapping the baseline.
  const reached: Journey['reached'] = {};
  let refineRun = 0;
  let restRun = 0;
  const lastSunday = addDays(startOfWeek(now), -1);
  const sundays: number[] = [];
  for (let t = lastSunday; addDays(t, -(RULES.windowDays - 1)) >= baselineEnd; t = addDays(t, -7)) sundays.unshift(t);
  for (const t of sundays) {
    const w = stats(windowOf(t, observed), byDay);
    if (w.observed < RULES.minObserved) { refineRun = 0; restRun = 0; continue; }
    refineRun = refined(w, baseline, signal) ? refineRun + 1 : 0;
    restRun = rested(w, baseline, signal, activity) ? restRun + 1 : 0;
    if (refineRun >= RULES.refineWeeks) reached.refinement ??= t;
    if (restRun >= RULES.restWeeks) reached.equilibrium ??= t;
  }
  if (reached.equilibrium) reached.refinement = Math.min(reached.refinement ?? Infinity, reached.equilibrium);

  const stage: JourneyStage = reached.equilibrium ? 'equilibrium' : reached.refinement ? 'refinement' : 'forging';
  let drift: Journey['drift'] = null;
  if (stage !== 'forging') {
    drift = recent.observed < RULES.minObserved ? 'unclear'
      : (stage === 'equilibrium' ? rested(recent, baseline, signal, activity) : refined(recent, baseline, signal)) ? 'steady' : 'drifting';
  }

  const thenSet = new Set(baseDays);
  const nowSet = new Set(recentDays);
  const densityThen = sessionDensity(events, data.sessions, thenSet);
  const densityNow = sessionDensity(events, data.sessions, nowSet);
  return {
    activityId: activity.id, stage, reached, drift, baselineDays, baseline, recent, signal,
    then: events.filter((e) => thenSet.has(startOfDay(e.at))),
    now: events.filter((e) => nowSet.has(startOfDay(e.at))),
    inSessions: densityThen !== null && densityNow !== null ? { then: densityThen, now: densityNow } : null,
    canRest: stage === 'equilibrium' && drift === 'steady' && !activity.settledAt,
  };
}

/** Activities that count: tracked day to day, or settled with their stage on record. */
export const journeyActivities = (data: AppData) => data.activities.filter((a) => !a.deleted);

export function readAll(data: AppData, now = Date.now()): Journey[] {
  return journeyActivities(data).map((a) => readJourney(data, a, now));
}

/** Stages reached since the person last acknowledged them. */
export function unseenStages(data: AppData, journeys = readAll(data)) {
  return journeys
    .filter((j) => rank(j.stage) > rank(data.journeySeen[j.activityId] ?? 'forging'))
    .map((j) => ({ activityId: j.activityId, stage: j.stage }));
}

/* Wording */

/** "about 5 a day", "about 3 a week", or "almost none". */
export function about(perDay: number): string {
  if (perDay >= 9.5) return `about ${Math.round(perDay)} a day`;
  if (perDay >= 1) return `about ${Math.round(perDay * 10) / 10} a day`;
  const week = perDay * 7;
  return week >= 0.75 ? `about ${Math.round(week)} a week` : 'almost none';
}

export const STAGE_COPY: Record<JourneyStage, { name: string; line: string }> = {
  forging: { name: 'Forging', line: 'Learning what moves you' },
  refinement: { name: 'Refinement', line: 'Handling it better' },
  equilibrium: { name: 'Equilibrium', line: 'Resisting feels natural' },
};

export function describe(j: Journey, name: string): string {
  const { baseline: b, recent: r } = j;
  if (j.stage === 'equilibrium') return `${name} is quiet now: ${about(r.mean)}, mostly light, nearly all resisted.`;
  if (j.stage === 'refinement') return `${name} has settled from ${about(b?.mean ?? 0)} to ${about(r.mean)}.`;
  if (!b) return j.baselineDays === 0 ? `Nothing recorded yet. Your first two weeks set the starting point.` : `Getting to know it: ${j.baselineDays} of ${RULES.baselineDays} days so far.`;
  if (!j.signal) return 'Urges are rare enough that a reading would be guesswork.';
  return `Your usual is ${about(b.mean)}. Still shaping, which takes weeks, not days.`;
}

export function evidence(j: Journey): string[] {
  const lines: string[] = [];
  const { baseline: b, recent: r } = j;
  if (b && j.stage !== 'forging') {
    lines.push(`Starting point: ${about(b.mean)}. Last two weeks: ${about(r.mean)}.`);
    if (r.lightShare !== null) lines.push(`${Math.round(r.lightShare * 100)}% of recent urges were mild or moderate.`);
    if (r.resistRate !== null) lines.push(`${Math.round(r.resistRate * 100)}% were resisted.`);
    if (j.inSessions) lines.push(`In sessions: ${about(j.inSessions.then).replace(' a day', ' an hour').replace(' a week', ' an hour')} then, ${about(j.inSessions.now).replace(' a day', ' an hour').replace(' a week', ' an hour')} now.`);
  }
  if (r.observed < RULES.minObserved && j.stage !== 'forging') lines.push(`Only ${r.observed} of the last 14 days were recorded. A few more check-ins would sharpen this.`);
  return lines;
}
