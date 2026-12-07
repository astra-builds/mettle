import { describe, expect, it } from 'vitest';
import { changes, load } from '../src/data/repository';
import { migrate, SCHEMA_VERSION } from '../src/data/schema';
import { sampleData } from '../src/dev/sample';
import { blankData } from '../src/state/defaults';
import type { AppData } from '../src/state/types';
import { disk } from './helpers';

async function saved(data: AppData) {
  const d = disk();
  const db = await d.open();
  await migrate(db);
  await db.transaction(changes(null, data));
  const restart = async () => {
    const again = await d.open();
    await migrate(again);
    return load(again);
  };
  return { db, restart };
}

/** Rounds the sample's fractional timestamps, which real records never have. */
const sample = () => JSON.parse(JSON.stringify(sampleData(), (k, v) => (/^(at|startedAt|endedAt|claimedAt)$/.test(k) && typeof v === 'number' ? Math.round(v) : v))) as AppData;

describe('records on disk', () => {
  it('reports a first launch as nothing stored', async () => {
    const db = await disk().open();
    await migrate(db);
    expect(await load(db)).toBeNull();
  });

  it('brings every record back after a restart', async () => {
    const data = sample();
    const { restart } = await saved(data);
    const loaded = (await restart())!;
    expect(loaded.events).toHaveLength(data.events.length);
    const byId = <T extends { id: string }>(list: T[]) => [...list].sort((a, b) => a.id.localeCompare(b.id));
    expect(byId(loaded.events)).toEqual(byId(data.events));
    expect(byId(loaded.sessions)).toEqual(byId(data.sessions));
    expect(loaded.activities).toEqual(data.activities.map((a) => ({ ...a })));
    expect(loaded.journal).toEqual(data.journal);
    expect(byId(loaded.rewards)).toEqual(byId(data.rewards));
    expect(loaded.reflections).toEqual(data.reflections);
    expect(loaded.strategies).toEqual(data.strategies);
    expect([...loaded.checkins].sort((a, b) => a.day - b.day)).toEqual([...data.checkins].sort((a, b) => a.day - b.day));
    expect(loaded.plans).toEqual(data.plans);
    expect(loaded.journeySeen).toEqual(data.journeySeen);
    expect(loaded.settings).toEqual(data.settings);
    expect(loaded.name).toBe('Sam');
    expect(loaded.onboarded).toBe(true);
  });

  it('keeps what a person says is natural, and what they have let rest', async () => {
    const data = sample();
    const next: AppData = { ...data, activities: data.activities.map((a) => (a.id === 'snacks' ? { ...a, naturalPerDay: 0.5, settledAt: 1_800_000_000_000 } : a)) };
    const { db, restart } = await saved(data);
    await db.transaction(changes(data, next));
    expect((await restart())!.activities.find((a) => a.id === 'snacks')).toMatchObject({ naturalPerDay: 0.5, settledAt: 1_800_000_000_000 });
  });

  it('upgrades a database made before stages, quiet days and plans existed', async () => {
    const d = disk();
    const db = await d.open();
    await db.transaction([
      { sql: 'CREATE TABLE schema_version (version INTEGER NOT NULL)' },
      { sql: 'CREATE TABLE activities (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL, goal TEXT NOT NULL, schedule TEXT, reward_title TEXT, reward_at INTEGER, paused INTEGER NOT NULL, deleted INTEGER NOT NULL)' },
      { sql: "INSERT INTO activities VALUES ('a', 'Old habit', '', 'Other', '', NULL, NULL, NULL, 0, 0)" },
      { sql: 'INSERT INTO schema_version (version) VALUES (1)' },
    ]);
    await migrate(db);
    await db.transaction([{ sql: 'INSERT INTO checkins (day, kind) VALUES (1, ?)', params: ['quiet'] }]);
    expect(await db.query('SELECT name, natural_per_day, settled_at FROM activities')).toEqual([{ name: 'Old habit', natural_per_day: null, settled_at: null }]);
  });

  it('writes only what changed', async () => {
    const data = sample();
    const [first] = data.events;
    const next = { ...data, events: data.events.map((e) => (e === first ? { ...e, note: 'corrected' } : e)) };
    const statements = changes(data, next);
    expect(statements).toHaveLength(1);
    expect(changes(next, next)).toEqual([]);
  });

  it('applies corrections and deletions', async () => {
    const data = sample();
    const { db, restart } = await saved(data);
    const [first, second] = data.events;
    const next: AppData = { ...data, name: 'Ada', strategies: ['Breathe'], events: data.events.filter((e) => e !== second).map((e) => (e === first ? { ...e, resisted: !e.resisted, intensity: undefined } : e)) };
    await db.transaction(changes(data, next));
    const loaded = (await restart())!;
    expect(loaded.events).toHaveLength(data.events.length - 1);
    expect(loaded.events.find((e) => e.id === first.id)).toMatchObject({ resisted: !first.resisted });
    expect(loaded.events.find((e) => e.id === first.id)).not.toHaveProperty('intensity');
    expect(loaded.strategies).toEqual(['Breathe']);
    expect(loaded.name).toBe('Ada');
  });

  it('leaves no records behind after erasing', async () => {
    const data = sample();
    const { db, restart } = await saved(data);
    await db.transaction(changes(data, { ...blankData(), onboarded: true }));
    const loaded = (await restart())!;
    expect([loaded.events, loaded.sessions, loaded.journal, loaded.rewards, loaded.activities, loaded.reflections].flat()).toEqual([]);
  });

  it('changes nothing when any part of a write fails', async () => {
    const { db, restart } = await saved(sample());
    await expect(db.transaction([{ sql: 'DELETE FROM events' }, { sql: 'INSERT INTO nowhere VALUES (1)' }])).rejects.toThrow();
    expect((await restart())!.events.length).toBeGreaterThan(0);
  });

  it('can migrate repeatedly, and refuses records from a newer app', async () => {
    const { db } = await saved(blankData());
    await migrate(db);
    await db.transaction([{ sql: 'INSERT INTO schema_version (version) VALUES (?)', params: [SCHEMA_VERSION + 1] }]);
    await expect(migrate(db)).rejects.toThrow(/newer version/);
  });
});
