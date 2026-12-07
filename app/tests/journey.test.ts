import { describe as suite, expect, it } from 'vitest';
import { addDays, DAY, HOUR, startOfDay } from '../src/lib/time';
import { about, needsYesterdayAnswer, readJourney, RULES } from '../src/progress/journey';
import { blankData } from '../src/state/defaults';
import type { AppData, Intensity, UrgeEvent } from '../src/state/types';

/** A Wednesday afternoon, so "last Sunday" is well defined. */
const NOW = new Date(2027, 2, 10, 15, 0).getTime();
const TODAY = startOfDay(NOW);

interface Day { n: number; intensity?: Intensity; slips?: number }

/** Builds a record from per-day counts, oldest day first, ending today. Days with n = null are unrecorded. */
function record(days: (Day | null | 'quiet')[], natural?: number): AppData {
  const data = { ...blankData('', ['phone']), onboarded: true };
  data.activities = data.activities.map((a) => ({ ...a, naturalPerDay: natural }));
  const events: UrgeEvent[] = [];
  days.forEach((day, i) => {
    const date = addDays(TODAY, i - (days.length - 1));
    if (day === 'quiet') return void data.checkins.push({ day: date, kind: 'quiet' });
    if (!day) return;
    for (let k = 0; k < day.n; k++) {
      events.push({ id: `${i}-${k}`, activityId: 'phone', at: date + 9 * HOUR + k * 60_000, resisted: k >= (day.slips ?? 0), intensity: day.intensity, triggers: [] });
    }
  });
  data.events = events;
  return data;
}

const stretch = (count: number, day: Day | 'quiet') => Array.from({ length: count }, () => day);
const journey = (data: AppData) => readJourney(data, data.activities[0], NOW);

suite('journey', () => {
  it('has nothing to say before anything is recorded', () => {
    expect(journey(record([])).stage).toBe('forging');
  });

  it('treats a high count early on as awareness, not a problem', () => {
    const j = journey(record(stretch(8, { n: 45 })));
    expect(j.stage).toBe('forging');
    expect(j.baseline).toBeNull();
    expect(j.baselineDays).toBe(8);
  });

  it('reads 40 to 50 urges a day falling to 2 or 3 as Equilibrium', () => {
    const j = journey(record([...stretch(14, { n: 45, intensity: 3 }), ...stretch(42, { n: 2, intensity: 1 })]));
    expect(j.stage).toBe('equilibrium');
    expect(j.reached.refinement).toBeDefined();
    expect(j.drift).toBe('steady');
    expect(j.canRest).toBe(true);
  });

  it('reaches Refinement when urges settle part of the way', () => {
    const j = journey(record([...stretch(14, { n: 10, intensity: 3 }), ...stretch(35, { n: 5, intensity: 2 })]));
    expect(j.stage).toBe('refinement');
    expect(j.reached.equilibrium).toBeUndefined();
  });

  it('needs weeks of evidence, not one good fortnight', () => {
    expect(journey(record([...stretch(14, { n: 10 }), ...stretch(14, { n: 4 })])).stage).toBe('forging');
  });

  it('does not mistake not recording for improvement', () => {
    const j = journey(record([...stretch(14, { n: 10 }), ...stretch(42, null)]));
    expect(j.stage).toBe('forging');
    expect(j.recent.observed).toBe(0);
  });

  it('counts a day marked quiet as a day watched', () => {
    const j = journey(record([...stretch(14, { n: 10, intensity: 3 }), ...stretch(42, 'quiet')]));
    expect(j.stage).toBe('equilibrium');
  });

  it('can see improvement in how heavy urges are, not only how many', () => {
    const j = journey(record([...stretch(14, { n: 6, intensity: 4 }), ...stretch(35, { n: 6, intensity: 1 })]));
    expect(j.stage).toBe('refinement');
  });

  it('keeps a reached stage through a busy stretch and says so gently', () => {
    const j = journey(record([...stretch(14, { n: 10, intensity: 3 }), ...stretch(35, { n: 4 }), ...stretch(14, { n: 9 })]));
    expect(j.stage).toBe('refinement');
    expect(j.drift).toBe('drifting');
  });

  it('will not call a slip-heavy fortnight natural', () => {
    const j = journey(record([...stretch(14, { n: 10 }), ...stretch(42, { n: 2, slips: 1 })]));
    expect(j.stage).toBe('refinement');
  });

  it('uses the person’s own idea of natural', () => {
    const days = [...stretch(14, { n: 10, intensity: 3 }), ...stretch(42, { n: 4, intensity: 1 })];
    expect(journey(record(days)).stage).toBe('refinement');
    expect(journey(record(days, 5)).stage).toBe('equilibrium');
  });

  it('measures nothing when there is too little to measure', () => {
    const j = journey(record([...stretch(14, { n: 0 }), { n: 1 }, ...stretch(41, 'quiet')].filter(Boolean) as Day[]));
    expect(j.signal).toBe(false);
    expect(j.stage).toBe('forging');
  });

  it('ignores a partly finished week when deciding what has been reached', () => {
    const days = [...stretch(14, { n: 10, intensity: 3 }), ...stretch(12, { n: 2 })];
    expect(journey(record(days)).reached.refinement).toBeUndefined();
  });
});

suite('wording', () => {
  it.each([[45, 'about 45 a day'], [2.46, 'about 2.5 a day'], [0.4, 'about 3 a week'], [0.01, 'almost none']])('%s', (n, text) => {
    expect(about(n)).toBe(text);
  });
  it('keeps thresholds visible for tuning', () => {
    expect(RULES.refineWeeks).toBeLessThan(RULES.restWeeks);
    expect(DAY).toBeGreaterThan(0);
  });
});

suite('asking about yesterday', () => {
  it('waits until the person has begun', () => {
    expect(needsYesterdayAnswer(record([]), NOW)).toBe(false);
    expect(needsYesterdayAnswer(record([{ n: 2 }]), NOW)).toBe(false); // only today so far
  });
  it('asks when yesterday is unaccounted for', () => {
    expect(needsYesterdayAnswer(record([{ n: 2 }, null, { n: 1 }]), NOW)).toBe(true);
  });
  it('does not ask once yesterday has a record or an answer', () => {
    expect(needsYesterdayAnswer(record([{ n: 2 }, { n: 1 }, { n: 1 }]), NOW)).toBe(false);
    expect(needsYesterdayAnswer(record([{ n: 2 }, 'quiet', { n: 1 }]), NOW)).toBe(false);
    const answered = record([{ n: 2 }, null, { n: 1 }]);
    answered.checkins.push({ day: addDays(TODAY, -1), kind: 'unrecorded' });
    expect(needsYesterdayAnswer(answered, NOW)).toBe(false);
  });
});
