import { useEffect, useState } from 'react';
import { Confirm } from '../../components/Sheet';
import { LinkRow, Page, Section } from '../../components/ui';
import { plural } from '../../lib/time';
import { useNav } from '../../state/nav';
import { blankData, sampleData } from '../../state/sample';
import { useStore } from '../../state/store';

export function DataPrivacy() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const [progress, setProgress] = useState<number | null>(null);
  const [erasing, setErasing] = useState(false);
  const json = () => JSON.stringify({ exportedAt: new Date().toISOString(), activities: data.activities, events: data.events, sessions: data.sessions, journal: data.journal, rewards: data.rewards, reflections: data.reflections }, null, 2);

  useEffect(() => {
    if (progress === null || progress >= 100) return;
    const timer = window.setTimeout(() => setProgress(Math.min(100, progress + 9)), 110);
    return () => window.clearTimeout(timer);
  }, [progress]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([json()], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'mettle-records.json' });
    a.click();
    URL.revokeObjectURL(url);
    nav.notify({ message: 'Download started.' });
  };
  const copy = () => navigator.clipboard.writeText(json()).then(
    () => nav.notify({ message: 'Copied.' }),
    () => nav.notify({ message: 'Copying is blocked here. Use Download file.' }),
  );

  return (
    <Page title="Data and privacy">
      <ul className="promises">
        <li>Your records and journal stay on this phone.</li>
        <li>No account, no analytics, nothing sold or shared.</li>
        <li>You can take everything with you, or remove it all.</li>
      </ul>
      <Section title="Take it with you">
        <p>{plural(data.events.length, 'record')}, {plural(data.sessions.length, 'session')}, {plural(data.journal.length, 'journal page')}.</p>
        {progress === null && <button type="button" className="btn btn--primary btn--block" onClick={() => setProgress(0)}>Prepare export</button>}
        {progress !== null && progress < 100 && <div className="meter"><div role="progressbar" aria-label="Preparing export" aria-valuenow={progress}><i style={{ width: `${progress}%` }} /></div><small>Gathering your records</small></div>}
        {progress === 100 && (
          <>
            <pre className="export" tabIndex={0}>{json().slice(0, 420)}…</pre>
            <div className="split"><button type="button" className="btn btn--quiet" onClick={copy}>Copy</button><button type="button" className="btn btn--primary" onClick={download}>Download file</button></div>
          </>
        )}
      </Section>
      <Section title="Manage">
        <div className="group">
          <LinkRow icon="download" title="Restore sample history" hint="Six weeks of example records" onClick={() => { dispatch({ type: 'load', data: sampleData() }); nav.notify({ message: 'Sample history restored.' }); }} />
          <LinkRow icon="trash" title="Erase everything" hint="Records, journal, activities and rewards" onClick={() => setErasing(true)} />
        </div>
        <p className="note">Encrypted backups are planned for a later version.</p>
      </Section>
      {erasing && <Confirm title="Erase everything?" body="Every record and page will be removed from this phone. This cannot be undone." yes="Erase" onNo={() => setErasing(false)} onYes={() => { dispatch({ type: 'load', data: blankData(data.name) }); nav.reset(); nav.notify({ message: 'Everything has been erased.' }); }} />}
    </Page>
  );
}
