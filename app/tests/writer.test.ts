import { describe, expect, it, vi } from 'vitest';
import { load } from '../src/data/repository';
import { migrate } from '../src/data/schema';
import { createWriter } from '../src/data/writer';
import { blankData } from '../src/state/defaults';
import type { AppData, UrgeEvent } from '../src/state/types';
import { disk } from './helpers';

const urge = (id: string): UrgeEvent => ({ id, activityId: 'phone', at: Number(id), resisted: true, triggers: [] });
const withEvent = (d: AppData, id: string): AppData => ({ ...d, events: [...d.events, urge(id)] });

async function ready() {
  const d = disk();
  const db = await d.open();
  await migrate(db);
  const onError = vi.fn();
  const writer = createWriter(db, null, onError);
  const stored = async () => (await load(await d.open()))!;
  return { d, writer, onError, stored };
}

describe('writer', () => {
  it('keeps every record when saves arrive faster than the disk', async () => {
    const { writer, stored } = await ready();
    let data = blankData();
    for (let i = 1; i <= 20; i++) { data = withEvent(data, String(i)); void writer.save(data); }
    await writer.flush();
    expect((await stored()).events).toHaveLength(20);
  });

  it('keeps saving after a save with nothing to write', async () => {
    const { writer, stored } = await ready();
    const data = blankData();
    await writer.save(data);
    await writer.save(data);
    await writer.save(withEvent(data, '1'));
    expect((await stored()).events).toHaveLength(1);
  });

  it('reports a failed save and writes it on the next attempt', async () => {
    const { d, writer, onError, stored } = await ready();
    const first = blankData();
    await writer.save(first);
    d.state.failing = true;
    await writer.save(withEvent(first, '1'));
    expect(onError).toHaveBeenCalledOnce();
    d.state.failing = false;
    await writer.flush();
    expect((await stored()).events).toHaveLength(1);
  });
});
