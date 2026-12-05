import { Capacitor } from '@capacitor/core';
import { blankData } from '../state/defaults';
import type { AppData } from '../state/types';
import type { Db } from './db';
import { load } from './repository';
import { migrate } from './schema';
import { createWriter, type Writer } from './writer';

export interface Opened { initial: AppData; writer: Writer }

export async function openRecords(onError: (error: unknown) => void): Promise<Opened> {
  // Each platform downloads only its own driver.
  const db: Db = Capacitor.isNativePlatform()
    ? await (await import('./drivers/native')).openNativeDb()
    : await (await import('./drivers/web')).openWebDb();
  await migrate(db);
  const stored = await load(db);
  return { initial: stored ?? blankData(), writer: createWriter(db, stored, onError) };
}
