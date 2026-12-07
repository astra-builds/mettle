import { describe, expect, it } from 'vitest';
import { parseBackup, toBackup } from '../src/data/backup';
import { sampleData } from '../src/dev/sample';

const file = (patch: (raw: any) => void = () => {}) => {
  const raw = JSON.parse(toBackup(sampleData()));
  patch(raw);
  return JSON.stringify(raw);
};

describe('backup', () => {
  it('restores exactly what was saved', () => {
    const data = sampleData();
    expect(parseBackup(toBackup(data)).data).toEqual(JSON.parse(JSON.stringify(data)));
  });

  it.each([
    ['something that is not JSON', 'hello', /isn’t a Mettle backup/],
    ['some other JSON', '{"events":[]}', /isn’t a Mettle backup/],
    ['a newer format', file((r) => { r.version = 99; }), /newer version/],
    ['a damaged record', file((r) => { r.data.events[3].at = 'yesterday'; }), /damaged.*events\[3\]\.at/],
    ['a missing list', file((r) => { delete r.data.journal; }), /damaged/],
  ])('refuses %s', (_, contents, message) => {
    expect(() => parseBackup(contents)).toThrow(message);
  });

  it('still restores a backup made before quiet days and plans existed', () => {
    const { data } = parseBackup(file((r) => { delete r.data.checkins; delete r.data.plans; delete r.data.journeySeen; delete r.data.settings.soundByKind; delete r.data.settings.soundVolume; }));
    expect(data.checkins).toEqual([]);
    expect(data.plans).toEqual([]);
    expect(data.journeySeen).toEqual({});
    expect(data.settings.soundByKind).toEqual({});
  });

  it('refuses a plan that is not a plan', () => {
    expect(() => parseBackup(file((r) => { r.data.plans = [{ id: 'p', kind: 'Dancing' }]; }))).toThrow(/damaged/);
  });

  it('drops fields it does not know and fills settings added since', () => {
    const { data } = parseBackup(file((r) => { r.data.events[0].injected = '<script>'; delete r.data.settings.quickNotification; }));
    expect(data.events[0]).not.toHaveProperty('injected');
    expect(data.settings.quickNotification).toBe(false);
    expect(data.onboarded).toBe(true);
  });
});
