import type { Database, SqlJsStatic } from 'sql.js';
import type { Db, Value } from '../db';

/** Where the browser build keeps the database file between visits. */
export interface FileStore {
  read(): Promise<Uint8Array | null>;
  write(bytes: Uint8Array): Promise<void>;
}

export async function openSqlJs(SQL: SqlJsStatic, store: FileStore): Promise<Db> {
  const database: Database = new SQL.Database(await store.read());

  const select = <T,>(sql: string, params: Value[] = []) => {
    const statement = database.prepare(sql);
    try {
      statement.bind(params);
      const rows: T[] = [];
      while (statement.step()) rows.push(statement.getAsObject() as T);
      return rows;
    } finally {
      statement.free();
    }
  };

  return {
    async query<T>(sql: string, params?: Value[]) { return select<T>(sql, params); },
    async transaction(statements) {
      database.run('BEGIN');
      try {
        for (const s of statements) database.run(s.sql, s.params ?? []);
        database.run('COMMIT');
      } catch (error) {
        database.run('ROLLBACK');
        throw error;
      }
      await store.write(database.export());
    },
  };
}
