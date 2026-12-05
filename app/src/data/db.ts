export type Value = string | number | null;

export interface Statement { sql: string; params?: Value[] }

/** The little that Mettle asks of SQLite, so the phone, the browser and the tests share one repository. */
export interface Db {
  query<T = Record<string, Value>>(sql: string, params?: Value[]): Promise<T[]>;
  /** Every statement takes effect, or none does. */
  transaction(statements: Statement[]): Promise<void>;
}
