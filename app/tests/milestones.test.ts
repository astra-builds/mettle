import { describe, expect, it } from 'vitest';
import { earnedBySession } from '../src/state/selectors';
import { blankData } from '../src/state/defaults';
import type { AppData } from '../src/state/types';

describe('milestones earned in a session', () => {
  it('are worked out from the record, including the session itself', () => {
    const session = (id: number, open = false) => ({ id: `s${id}`, kind: 'Reading' as const, activityId: 'phone', startedAt: id, endedAt: open ? undefined : id + 1, pausedMs: 0 });
    const data: AppData = {
      ...blankData('', ['phone']),
      sessions: [...Array.from({ length: 9 }, (_, i) => session(i)), session(9, true)],
      events: [{ id: 'e', activityId: 'phone', at: 10, resisted: true, triggers: [], sessionId: 's9' }],
    };
    expect(earnedBySession(data, 's9', 20)).toEqual(expect.arrayContaining(['first', 'sessions']));
  });
});
