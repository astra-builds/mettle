import type { Db } from './db';

/** Append only. A released migration must never change, because it has already run on someone's phone. */
const MIGRATIONS: string[][] = [
  [
    `CREATE TABLE activities (
       id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL, goal TEXT NOT NULL,
       schedule TEXT, reward_title TEXT, reward_at INTEGER, paused INTEGER NOT NULL, deleted INTEGER NOT NULL)`,
    `CREATE TABLE events (
       id TEXT PRIMARY KEY, activity_id TEXT NOT NULL, at INTEGER NOT NULL, resisted INTEGER NOT NULL, intensity INTEGER,
       note TEXT, triggers TEXT NOT NULL, strategy TEXT, session_id TEXT, added_later INTEGER NOT NULL)`,
    'CREATE INDEX events_at ON events (at)',
    `CREATE TABLE sessions (
       id TEXT PRIMARY KEY, kind TEXT NOT NULL, activity_id TEXT NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER,
       planned_min INTEGER, paused_ms INTEGER NOT NULL, paused_at INTEGER, note TEXT)`,
    `CREATE TABLE journal (
       id TEXT PRIMARY KEY, at INTEGER NOT NULL, mood INTEGER, doing TEXT NOT NULL, trigger_text TEXT NOT NULL,
       helped TEXT NOT NULL, hard TEXT NOT NULL, free TEXT NOT NULL)`,
    'CREATE TABLE rewards (id TEXT PRIMARY KEY, title TEXT NOT NULL, target INTEGER NOT NULL, claimed_at INTEGER)',
    'CREATE TABLE reflections (at INTEGER PRIMARY KEY, text TEXT NOT NULL)',
    'CREATE TABLE strategies (position INTEGER PRIMARY KEY, name TEXT NOT NULL)',
    'CREATE TABLE preferences (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
  ],
  [
    // Journey stages, quiet days and planned sessions.
    'ALTER TABLE activities ADD COLUMN natural_per_day REAL',
    'ALTER TABLE activities ADD COLUMN settled_at INTEGER',
    'CREATE TABLE checkins (day INTEGER PRIMARY KEY, kind TEXT NOT NULL)',
    `CREATE TABLE plans (
       id TEXT PRIMARY KEY, kind TEXT NOT NULL, activity_id TEXT NOT NULL, time TEXT NOT NULL, minutes INTEGER NOT NULL,
       days TEXT NOT NULL, on_date INTEGER, strategy TEXT, nudge INTEGER NOT NULL)`,
  ],
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export async function migrate(db: Db): Promise<void> {
  // Deleted writing is overwritten on disk, not merely unlinked.
  await db.query('PRAGMA secure_delete = ON');
  // A table of our own: the native plugin manages PRAGMA user_version for itself.
  await db.transaction([{ sql: 'CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)' }]);
  const [row] = await db.query<{ version: number | null }>('SELECT MAX(version) AS version FROM schema_version');
  const current = row?.version ?? 0;
  if (current > SCHEMA_VERSION) throw new Error('These records were written by a newer version of Mettle. Update the app to open them.');
  for (let v = current; v < SCHEMA_VERSION; v++) {
    await db.transaction([...MIGRATIONS[v].map((sql) => ({ sql })), { sql: 'INSERT INTO schema_version (version) VALUES (?)', params: [v + 1] }]);
  }
}
