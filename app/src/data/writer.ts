import type { AppData } from '../state/types';
import type { Db } from './db';
import { changes } from './repository';

export interface Writer {
  /** Persist this state. Saves made while one is running are merged into the next. */
  save(data: AppData): Promise<void>;
  /** Resolves once everything handed to `save` is on disk, or a write has failed. */
  flush(): Promise<void>;
}

export function createWriter(db: Db, stored: AppData | null, onError: (error: unknown) => void): Writer {
  let saved = stored;
  let pending: AppData | null = null;
  let running: Promise<void> | null = null;

  async function drain() {
    await Promise.resolve();
    try {
      while (pending) {
        const target: AppData = pending;
        pending = null;
        try {
          const statements = changes(saved, target);
          if (statements.length) await db.transaction(statements);
          saved = target;
        } catch (error) {
          // Keep it: the next save compares against what is truly on disk and tries again.
          pending ??= target;
          onError(error);
          return;
        }
      }
    } finally {
      running = null;
    }
  }

  const start = () => (running ??= drain());

  return {
    save(data) { pending = data; return start(); },
    flush() { return pending ? start() : running ?? Promise.resolve(); },
  };
}
