import { Empty, IconButton, TabHeader } from '../../components/ui';
import { addDays, relativeDay, startOfDay, weekdayLetter } from '../../lib/time';
import { useNav } from '../../state/nav';
import { onDay, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { JournalEntry } from '../../state/types';
import { MoodGlyph, MOODS } from './Mood';

const preview = (e: JournalEntry) => e.free || e.trigger || e.doing || e.helped || e.hard || 'A mood, noted.';

export function Journal() {
  const { data } = useStore();
  const nav = useNav();
  const write = () => nav.open({ type: 'journalForm' });
  const written = data.journal.some((j) => j.at >= startOfDay(Date.now()));
  const days = Array.from({ length: 7 }, (_, i) => addDays(startOfDay(Date.now()), i - 6));

  return (
    <div className="tab scroll">
      <TabHeader title="Journal" sub="A few lines are plenty" action={<IconButton icon="edit" label="Write a page" onClick={write} />} />
      <div className="weekstrip">
        {days.map((d) => {
          const entry = data.journal.find((j) => startOfDay(j.at) === d);
          return (
            <button key={d} type="button" disabled={!entry} onClick={() => entry && nav.open({ type: 'journalEntry', id: entry.id })} aria-label={`${relativeDay(d)}: ${entry ? 'read page' : 'no page'}`}>
              <span>{weekdayLetter(d)}</span>
              <b className={entry ? 'has' : ''}>{new Date(d).getDate()}</b>
            </button>
          );
        })}
      </div>
      {!written && (
        <button type="button" className="paper paper--prompt" onClick={write}>
          <small>Today’s page</small>
          <strong>{totals(onDay(data.events, Date.now())).gaveIn ? 'Something was harder today. What was it?' : 'What pulled at you today, and what helped?'}</strong>
          <span>Start writing</span>
        </button>
      )}
      {data.journal.length === 0 ? (
        <Empty title="Your pages will gather here" body="Write when something stands out. Over time you may notice what sets urges off." />
      ) : (
        <div className="stack">
          {data.journal.map((e) => (
            <button key={e.id} type="button" className="paper" onClick={() => nav.open({ type: 'journalEntry', id: e.id })}>
              <span className="paper__head">
                <small>{relativeDay(e.at)}</small>
                {e.mood && <span className="paper__mood"><MoodGlyph mood={e.mood} size={24} />{MOODS[e.mood]}</span>}
              </span>
              <span className="paper__text">{preview(e)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
