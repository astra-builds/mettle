import { DEFAULT_SETTINGS } from '../state/defaults';
import type { AppData } from '../state/types';
import type { Db, Statement, Value } from './db';
import { TABLES, type Table } from './tables';

const PREFERENCES = ['onboarded', 'name', 'selectedActivityId', 'settings', 'journeySeen'] as const;

/** Rows to write for one table. The reducer never mutates, so an unchanged object means an unchanged row. */
function tableChanges<T>(table: Table<T>, previous: T[], next: T[]): Statement[] {
  const keyOf = (item: T) => table.toRow(item)[table.key];
  const before = new Map<Value, T>(previous.map((item) => [keyOf(item), item]));
  const statements: Statement[] = [];
  for (const item of next) {
    const key = keyOf(item);
    if (before.get(key) !== item) {
      const row = table.toRow(item);
      const columns = Object.keys(row);
      const updates = columns.filter((c) => c !== table.key).map((c) => `${c} = excluded.${c}`);
      statements.push({
        sql: `INSERT INTO ${table.name} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) ON CONFLICT (${table.key}) DO UPDATE SET ${updates.join(', ')}`,
        params: Object.values(row),
      });
    }
    before.delete(key);
  }
  for (const key of before.keys()) statements.push({ sql: `DELETE FROM ${table.name} WHERE ${table.key} = ?`, params: [key] });
  return statements;
}

/** The statements that turn the stored `previous` into `next`. Pass null when nothing is stored yet. */
export function changes(previous: AppData | null, next: AppData): Statement[] {
  const statements = Object.values(TABLES).flatMap((table) => {
    const t = table as unknown as Table<unknown>;
    const before = previous ? t.items(previous) : [];
    const after = t.items(next);
    return before === after ? [] : tableChanges(t, before, after);
  });
  if (previous?.strategies !== next.strategies) {
    statements.push({ sql: 'DELETE FROM strategies' });
    next.strategies.forEach((name, i) => statements.push({ sql: 'INSERT INTO strategies (position, name) VALUES (?, ?)', params: [i, name] }));
  }
  for (const key of PREFERENCES) {
    if (previous && previous[key] === next[key]) continue;
    statements.push({ sql: 'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', params: [key, JSON.stringify(next[key])] });
  }
  return statements;
}

/** Null means a first launch: nothing has ever been saved. */
export async function load(db: Db): Promise<AppData | null> {
  const stored = await db.query<{ key: string; value: string }>('SELECT key, value FROM preferences');
  if (!stored.length) return null;
  const pref = Object.fromEntries(stored.map((r) => [r.key, JSON.parse(r.value)]));
  const read = async <T,>(t: Table<T>) => (await db.query(`SELECT * FROM ${t.name} ORDER BY ${t.order}`)).map(t.fromRow);
  const strategies = await db.query<{ name: string }>('SELECT name FROM strategies ORDER BY position');
  return {
    onboarded: pref.onboarded ?? false,
    name: pref.name ?? '',
    selectedActivityId: pref.selectedActivityId ?? '',
    // Settings added by later versions fall back to their defaults.
    settings: { ...DEFAULT_SETTINGS, ...pref.settings },
    activities: await read(TABLES.activities),
    events: await read(TABLES.events),
    sessions: await read(TABLES.sessions),
    journal: await read(TABLES.journal),
    rewards: await read(TABLES.rewards),
    reflections: await read(TABLES.reflections),
    checkins: await read(TABLES.checkins),
    plans: await read(TABLES.plans),
    journeySeen: pref.journeySeen ?? {},
    strategies: strategies.map((s) => s.name),
  };
}
