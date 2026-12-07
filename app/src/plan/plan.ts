import { HOUR, MIN, addDays, startOfDay } from '../lib/time';
import { periods } from '../state/selectors';
import type { AppData, PlannedBlock, Session } from '../state/types';

/** A day this full stops being protection and starts being a to-do list. */
export const MAX_PER_DAY = 5;
export const LENGTHS = [25, 45, 60, 90];
const EARLY = 20 * MIN; // a session begun this early still counts as the plan being kept
const LATE = 60 * MIN;
const NUDGE_WINDOW = 15 * MIN; // how long before the start a block is offered

export const weekdayIndex = (t: number) => (new Date(t).getDay() + 6) % 7;

export function atTime(day: number, clock: string): number {
  const [h, m] = clock.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

export interface Occurrence { block: PlannedBlock; day: number; start: number; end: number }
export type OccurrenceState = 'kept' | 'due' | 'upcoming' | 'passed';

export const occursOn = (b: PlannedBlock, day: number) => (b.onDate !== undefined ? startOfDay(b.onDate) === day : !!b.days[weekdayIndex(day)]);

export function occurrences(plans: PlannedBlock[], day: number): Occurrence[] {
  return plans
    .filter((b) => occursOn(b, day))
    .map((block) => ({ block, day, start: atTime(day, block.time), end: atTime(day, block.time) + block.minutes * MIN }))
    .sort((a, b) => a.start - b.start);
}

export function stateOf(o: Occurrence, sessions: Session[], now: number): OccurrenceState {
  if (sessions.some((s) => s.startedAt >= o.start - EARLY && s.startedAt <= o.start + LATE)) return 'kept';
  if (now < o.start - NUDGE_WINDOW) return 'upcoming';
  return now <= o.start + LATE ? 'due' : 'passed';
}

/** The planned session that is ready to begin, if any. */
export function dueBlock(data: Pick<AppData, 'plans' | 'sessions'>, now = Date.now()): Occurrence | null {
  const today = startOfDay(now);
  return occurrences(data.plans, today).find((o) => stateOf(o, data.sessions, now) === 'due') ?? null;
}

export function nextBlock(data: Pick<AppData, 'plans' | 'sessions'>, now = Date.now()): Occurrence | null {
  for (let i = 0; i < 8; i++) {
    const day = addDays(startOfDay(now), i);
    const found = occurrences(data.plans, day).find((o) => o.end > now && stateOf(o, data.sessions, now) !== 'kept');
    if (found) return found;
  }
  return null;
}

/** Plans stay small: refuse a block that would make any affected day too full. */
export function crowded(plans: PlannedBlock[], block: PlannedBlock, now = Date.now()): string | null {
  const others = plans.filter((p) => p.id !== block.id);
  const days = block.onDate !== undefined ? [startOfDay(block.onDate)] : Array.from({ length: 7 }, (_, i) => addDays(startOfDay(now), i)).filter((d) => occursOn(block, d));
  const full = days.some((d) => occurrences(others, d).length >= MAX_PER_DAY);
  return full ? 'That day already has five. Mettle keeps plans small, so choose another day or remove one.' : null;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function daysLabel(b: PlannedBlock): string {
  if (b.onDate !== undefined) return new Date(b.onDate).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const on = b.days.map((d, i) => (d ? i : -1)).filter((i) => i >= 0);
  if (on.length === 7) return 'Every day';
  if (on.length === 5 && on.every((i) => i < 5)) return 'Weekdays';
  if (on.length === 2 && on[0] === 5 && on[1] === 6) return 'Weekends';
  return on.map((i) => DAYS[i]).join(' ') || 'No days chosen';
}

/** One of the two hardest stretches of the day that has nothing planned in it yet. */
export function unprotectedWindow(data: AppData) {
  if (data.events.length < 10) return null;
  const hard = [...periods(data.events)].sort((a, b) => b.count - a.count).slice(0, 2).filter((p) => p.count >= 5);
  const open = hard.find((p) => !data.plans.some((b) => {
    const h = Number(b.time.split(':')[0]);
    return h >= p.from && h < p.to;
  }));
  return open ? { name: open.name, from: open.from, to: open.to === 24 ? 0 : open.to, time: `${String(open.from).padStart(2, '0')}:00` } : null;
}

export const hours = (ms: number) => ms / HOUR;
