import initSqlJs from 'sql.js';
import { openSqlJs, type FileStore } from '../src/data/drivers/sqljs';

const SQL = await initSqlJs();

/** The browser driver with its file kept in memory, so a "restart" is just opening it again. */
export function disk() {
  let bytes: Uint8Array | null = null;
  const state = { writes: 0, failing: false };
  const store: FileStore = {
    read: async () => bytes,
    write: async (next) => {
      if (state.failing) throw new Error('disk full');
      state.writes++;
      bytes = next;
    },
  };
  return { state, open: () => openSqlJs(SQL, store) };
}
