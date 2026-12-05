import { useState } from 'react';
import { Page, Segmented } from '../../components/ui';
import { uid } from '../../lib/time';
import { useNav } from '../../state/nav';
import { useStore } from '../../state/store';
import type { JournalEntry } from '../../state/types';
import { MoodPicker } from './Mood';

export const PROMPTS = [
  ['doing', 'What were you doing?', 'Revising, working, lying in bed'],
  ['trigger', 'What set off the urge?', 'Boredom, a notification, tiredness'],
  ['helped', 'What helped you resist?', 'Anything, however small'],
  ['hard', 'What made it difficult?', 'Be as plain as you like'],
] as const;

export function JournalForm({ id, prefill }: { id?: string; prefill?: string }) {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const existing = data.journal.find((j) => j.id === id);
  const [entry, setEntry] = useState<JournalEntry>(() => existing ?? { id: uid(), at: Date.now(), doing: prefill ?? '', trigger: '', helped: '', hard: '', free: '' });
  const [mode, setMode] = useState<'guided' | 'free'>(existing && existing.free && !existing.doing ? 'free' : 'guided');
  const set = (patch: Partial<JournalEntry>) => setEntry((e) => ({ ...e, ...patch }));
  const blank = !entry.mood && !(entry.doing + entry.trigger + entry.helped + entry.hard + entry.free).trim();

  const save = () => {
    dispatch({ type: 'journal/save', entry });
    nav.close();
    nav.notify({ message: 'Page saved.' });
  };

  return (
    <Page title={existing ? 'Edit page' : 'Today’s page'} footer={<><p className="muted center">{blank ? 'Pick a mood or write a line to save.' : 'Every field is optional.'}</p><button type="button" className="btn btn--primary btn--block" disabled={blank} onClick={save}>Save page</button></>}>
      <p className="label">How do you feel now?</p>
      <MoodPicker value={entry.mood} onChange={(mood) => set({ mood })} />
      <Segmented label="Writing style" value={mode} onChange={setMode} options={[['guided', 'With prompts'], ['free', 'Open page']]} />
      {mode === 'guided' ? PROMPTS.map(([key, question, hint]) => (
        <label key={key} className="ruled"><span>{question}</span><textarea rows={2} placeholder={hint} value={entry[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>
      )) : (
        <label className="ruled ruled--open"><span className="sr-only">Open page</span><textarea rows={12} placeholder="Whatever is on your mind." value={entry.free} onChange={(e) => set({ free: e.target.value })} /></label>
      )}
    </Page>
  );
}
