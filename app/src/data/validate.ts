/** Small shape checks for data arriving from outside the app. */
export type Check<T> = (value: unknown, path: string) => T;

export class Invalid extends Error {}

const fail = (path: string): never => { throw new Invalid(`${path} is not what Mettle expects`); };

export const text: Check<string> = (v, p) => (typeof v === 'string' ? v : fail(p));
export const num: Check<number> = (v, p) => (typeof v === 'number' && Number.isFinite(v) ? v : fail(p));
export const bool: Check<boolean> = (v, p) => (typeof v === 'boolean' ? v : fail(p));

export const oneOf = <T extends string | number>(...allowed: T[]): Check<T> => (v, p) => (allowed.includes(v as T) ? (v as T) : fail(p));

export const optional = <T,>(check: Check<T>): Check<T | undefined> => (v, p) => (v === undefined || v === null ? undefined : check(v, p));

export const list = <T,>(check: Check<T>): Check<T[]> => (v, p) => (Array.isArray(v) ? v.map((item, i) => check(item, `${p}[${i}]`)) : fail(p));

/** Unknown keys are dropped and absent optional ones stay absent. */
export const shape = <T extends object>(checks: { [K in keyof Required<T>]: Check<T[K]> }): Check<T> => (v, p) => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(p);
  const out: Record<string, unknown> = {};
  for (const [key, check] of Object.entries(checks) as [string, Check<unknown>][]) {
    const value = check((v as Record<string, unknown>)[key], `${p}.${key}`);
    if (value !== undefined) out[key] = value;
  }
  return out as T;
};

/** Older backups predate some fields: fall back rather than refuse them. */
export const fallback = <T,>(check: Check<T>, value: T): Check<T> => (v, p) => (v === undefined || v === null ? value : check(v, p));

export const dictionary = <T,>(check: Check<T>): Check<Record<string, T>> => (v, p) => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(p);
  return Object.fromEntries(Object.entries(v as object).map(([k, item]) => [k, check(item, `${p}.${k}`)]));
};
