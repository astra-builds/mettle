import { useRef, useState } from 'react';
import { Confirm } from '../../components/Sheet';
import { LinkRow, Page, Section } from '../../components/ui';
import { MAX_BACKUP_BYTES, parseBackup, toBackup } from '../../data/backup';
import { plural, shortDate } from '../../lib/time';
import { clearSharedBackups, saveBackup } from '../../platform/files';
import { isNative } from '../../platform/platform';
import { useNav } from '../../state/nav';
import { blankData } from '../../state/defaults';
import { useStore } from '../../state/store';
import type { AppData } from '../../state/types';

export function DataPrivacy() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [found, setFound] = useState<{ data: AppData; exportedAt: string } | null>(null);
  const [erasing, setErasing] = useState(false);

  const save = async () => {
    setBusy(true);
    setProblem('');
    try {
      await saveBackup(toBackup(data));
      nav.notify({ message: isNative() ? 'Backup shared.' : 'Backup downloaded.' });
    } catch {
      setProblem('The backup wasn’t saved. Try again, and choose where to keep it.');
    } finally {
      setBusy(false);
    }
  };

  const read = async (file?: File) => {
    if (!file) return;
    setProblem('');
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('That file is too large to be a Mettle backup.');
      setFound(parseBackup(await file.text()));
    } catch (error) {
      setProblem((error as Error).message);
    }
  };

  const erase = () => {
    // Records go; how the app looks and behaves stays.
    dispatch({ type: 'load', data: { ...blankData(data.name), onboarded: true, settings: data.settings } });
    clearSharedBackups().catch((error) => console.error('Cached backups could not be removed', error));
    nav.reset();
    nav.notify({ message: 'Everything has been erased.' });
  };

  const restore = (records: AppData) => {
    dispatch({ type: 'load', data: records });
    nav.reset();
    nav.notify({ message: `Restored ${plural(records.events.length, 'record')}.` });
  };

  return (
    <Page title="Data and privacy">
      <ul className="promises">
        <li>Your records and journal are stored on this phone.</li>
        <li>No account, no analytics, nothing sold or shared.</li>
        <li>You can take everything with you, or remove it all.</li>
      </ul>
      <Section title="Backup">
        <p>{plural(data.events.length, 'record')}, {plural(data.sessions.length, 'session')}, {plural(data.journal.length, 'journal page')}.</p>
        <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={save}>{busy ? 'Saving backup' : 'Save a backup'}</button>
        <p className="note">The file holds your journal in plain text. Keep it somewhere only you can open. Mettle keeps no other copy, so a lost or reset phone means lost records without one.</p>
        <div className="group">
          <LinkRow icon="download" title="Restore from a backup" hint="Replaces what is on this phone" onClick={() => picker.current?.click()} />
          <LinkRow icon="trash" title="Erase everything" hint="Records, journal, activities and rewards" onClick={() => setErasing(true)} />
        </div>
        <input ref={picker} type="file" accept="application/json,.json" hidden onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
        {problem && <p className="error" role="alert">{problem}</p>}
      </Section>
      {found && <Confirm title="Restore this backup?" body={`Saved ${shortDate(Date.parse(found.exportedAt))}, with ${plural(found.data.events.length, 'record')} and ${plural(found.data.journal.length, 'journal page')}. It replaces everything on this phone now.`} yes="Restore" keep="Cancel" onNo={() => setFound(null)} onYes={() => restore(found.data)} />}
      {erasing && <Confirm title="Erase everything?" body="Every record and page will be removed from this phone. This cannot be undone." yes="Erase" onNo={() => setErasing(false)} onYes={erase} />}
    </Page>
  );
}
