import { describe, expect, it } from 'vitest';
import { blankData } from '../src/state/defaults';
import { unprotectedWindow } from '../src/plan/plan';
import { crowded, daysLabel, dueBlock, nextBlock, occurrences, stateOf, MAX_PER_DAY } from '../src/plan/plan';
import { startOfDay } from '../src/lib/time';
import type { PlannedBlock, Session } from '../src/state/types';

const MON = new Date(2027, 2, 8).getTime(); // a Monday
const at = (day: number, h: number, m = 0) => new Date(new Date(day).setHours(h, m, 0, 0)).getTime();
const block = (patch: Partial<PlannedBlock> = {}): PlannedBlock => ({ id: 'b', kind: 'Studying', activityId: 'phone', time: '19:00', minutes: 45, days: [true, true, true, true, true, false, false], nudge: false, ...patch });
const session = (startedAt: number): Session => ({ id: 's', kind: 'Studying', activityId: 'phone', startedAt, pausedMs: 0 });

describe('planned sessions', () => {
  it('repeat on the chosen weekdays only', () => {
    const plans = [block()];
    expect(occurrences(plans, MON)).toHaveLength(1);
    expect(occurrences(plans, MON + 5 * 86_400_000)).toHaveLength(0); // Saturday
  });

  it('can be set for one day only', () => {
    const plans = [block({ days: Array(7).fill(false), onDate: MON })];
    expect(occurrences(plans, MON)).toHaveLength(1);
    expect(occurrences(plans, MON + 86_400_000)).toHaveLength(0);
  });

  it('are offered shortly before they start and until an hour after', () => {
    const [o] = occurrences([block()], MON);
    expect(stateOf(o, [], at(MON, 12))).toBe('upcoming');
    expect(stateOf(o, [], at(MON, 18, 50))).toBe('due');
    expect(stateOf(o, [], at(MON, 19, 59))).toBe('due');
    expect(stateOf(o, [], at(MON, 20, 30))).toBe('passed');
  });

  it('count as kept when a session begins near the time, and then are no longer due', () => {
    const [o] = occurrences([block()], MON);
    const sessions = [session(at(MON, 19, 10))];
    expect(stateOf(o, sessions, at(MON, 19, 30))).toBe('kept');
    expect(dueBlock({ plans: [block()], sessions }, at(MON, 19, 30))).toBeNull();
  });

  it('are never marked missed: a passed block just stops being offered', () => {
    expect(dueBlock({ plans: [block()], sessions: [] }, at(MON, 22))).toBeNull();
  });

  it('find the next block, looking into the coming days', () => {
    const next = nextBlock({ plans: [block()], sessions: [] }, at(MON, 21));
    expect(startOfDay(next!.start)).toBe(MON + 86_400_000);
  });

  it('keep a day small', () => {
    const plans = Array.from({ length: MAX_PER_DAY }, (_, i) => block({ id: `p${i}`, time: `0${i + 6}:00` }));
    expect(crowded(plans, block({ id: 'new', time: '20:00' }), at(MON, 9))).toMatch(/five/);
    expect(crowded(plans, plans[0], at(MON, 9))).toBeNull();
    expect(crowded(plans, block({ id: 'new', days: [false, false, false, false, false, true, true] }), at(MON, 9))).toBeNull();
  });

  it.each([[[true, true, true, true, true, true, true], 'Every day'], [[true, true, true, true, true, false, false], 'Weekdays'], [[false, false, false, false, false, true, true], 'Weekends'], [[true, false, true, false, true, false, false], 'Mon Wed Fri']])('describes %j', (days, label) => {
    expect(daysLabel(block({ days }))).toBe(label);
  });

  it('points at a hard stretch that has no plan, and stops once it does', () => {
    const data = { ...blankData('', ['phone']), events: Array.from({ length: 12 }, (_, i) => ({ id: `e${i}`, activityId: 'phone', at: at(MON, 22, i), resisted: true, triggers: [] })) };
    expect(unprotectedWindow(data)).toMatchObject({ name: 'Late evening', time: '21:00' });
    expect(unprotectedWindow({ ...data, plans: [block({ time: '22:00' })] })).toBeNull();
  });

  it('says nothing until there is enough to go on', () => {
    expect(unprotectedWindow(blankData('', ['phone']))).toBeNull();
  });
});
