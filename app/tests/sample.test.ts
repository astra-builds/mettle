import { describe, expect, it } from 'vitest';
import { sampleData } from '../src/dev/sample';
import { readAll } from '../src/progress/journey';
import { totals } from '../src/state/selectors';

describe('sample history', () => {
  const data = sampleData(new Date(2027, 2, 10, 15, 0).getTime());
  it('has a lived-in record, short of two hundred and fifty resisted urges', () => {
    const { resisted } = totals(data.events);
    expect(resisted).toBeGreaterThan(100);
    expect(resisted).toBeLessThan(250);
  });
  it('shows each stage somewhere', () => {
    const stages = Object.fromEntries(readAll(data, new Date(2027, 2, 10, 15, 0).getTime()).map((j) => [j.activityId, j.stage]));
    expect(stages.snacks).toBe('equilibrium');
    expect(stages.phone).toBe('refinement');
    expect(stages.youtube).toBe('forging');
  });
});
