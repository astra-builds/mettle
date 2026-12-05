import { useState } from 'react';
import { Confirm } from '../../components/Sheet';
import { IconButton, Page } from '../../components/ui';
import { clock, longDate, plural } from '../../lib/time';
import { useNav } from '../../state/nav';
import { onDay, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { PROMPTS } from './JournalForm';
import { MoodGlyph, MOODS } from './Mood';

export function JournalEntryView({ id }: { id: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const [confirming, setConfirming] = useState(false);
  const e = data.journal.find((j) => j.id === id);
  if (!e) return null;
  const t = totals(onDay(data.events, e.at));

  return (
    <Page title="Journal" action={<IconButton icon="edit" label="Edit page" onClick={() => nav.open({ type: 'journalForm', id })} />}>
      <article className="read">
        <h2 className="headline">{longDate(e.at)}</h2>
        <p className="muted">Written at {clock(e.at)}. That day: {plural(t.urges, 'urge')}, {t.resisted} resisted.</p>
        {e.mood && <p className="read__mood"><MoodGlyph mood={e.mood} />{MOODS[e.mood]}</p>}
        {PROMPTS.map(([key, question]) => e[key] && <section key={key}><h3>{question}</h3><p>{e[key]}</p></section>)}
        {e.free && <section><p>{e.free}</p></section>}
      </article>
      <button type="button" className="btn btn--text-danger" onClick={() => setConfirming(true)}>Delete page</button>
      {confirming && <Confirm title="Delete this page?" body="The writing will be removed. Your urge records are not affected." yes="Delete" onNo={() => setConfirming(false)} onYes={() => { dispatch({ type: 'journal/delete', id }); nav.close(); nav.notify({ message: 'Page deleted.', actionLabel: 'Undo', action: () => dispatch({ type: 'journal/save', entry: e }) }); }} />}
    </Page>
  );
}
