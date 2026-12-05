import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import type { Db } from '../db';

const NAME = 'mettle';

/** SQLite on the phone, in the app's private storage. */
export async function openNativeDb(): Promise<Db> {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  // The web view can reload while the native connection survives.
  await sqlite.checkConnectionsConsistency();
  const exists = (await sqlite.isConnection(NAME, false)).result;
  const connection = exists ? await sqlite.retrieveConnection(NAME, false) : await sqlite.createConnection(NAME, false, 'no-encryption', 1, false);
  await connection.open();

  return {
    async query<T>(sql: string, params: unknown[] = []) {
      return ((await connection.query(sql, params)).values ?? []) as T[];
    },
    async transaction(statements) {
      await connection.executeSet(statements.map((s) => ({ statement: s.sql, values: s.params ?? [] })), true);
    },
  };
}
