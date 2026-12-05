import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import type { Db } from '../db';
import { openSqlJs, type FileStore } from './sqljs';

const STORE = 'files';
const FILE = 'mettle.sqlite';

function indexedDbStore(): FileStore {
  const opened = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('mettle', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const run = async <T,>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>) => {
    const tx = (await opened).transaction(STORE, mode);
    const request = work(tx.objectStore(STORE));
    return new Promise<T>((resolve, reject) => {
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  };
  return {
    read: async () => ((await run('readonly', (s) => s.get(FILE))) as Uint8Array | undefined) ?? null,
    write: async (bytes) => { await run('readwrite', (s) => s.put(bytes, FILE)); },
  };
}

/** Real SQLite in the browser, for development and for trying the app on a computer. */
export async function openWebDb(): Promise<Db> {
  void navigator.storage?.persist?.();
  return openSqlJs(await initSqlJs({ locateFile: () => wasmUrl }), indexedDbStore());
}
