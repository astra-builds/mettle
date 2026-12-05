import { useState } from 'react';
import { Disc } from '../../components/Disc';
import { ringsFrom } from '../../components/discPaint';
import { IconButton } from '../../components/ui';
import { shortDate, addDays, startOfDay } from '../../lib/time';
import { useNav } from '../../state/nav';
import { activityName, periods, ranked, rollingWeek, topStrategies, topTriggers, totals } from '../../state/selectors';
import { useStore } from '../../state/store';

export function WeeklyReview() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const [page, setPage] = useState(0);
  const [text, setText] = useState('');
  const events = rollingWeek(data.events);
  const t = totals(events);
  const before = totals(rollingWeek(data.events, 1));
  const hardest = ranked(events.filter((e) => !e.resisted).map((e) => activityName(data, e.activityId)))[0];
  const most = ranked(events.map((e) => activityName(data, e.activityId)))[0];
  const help = topStrategies(events)[0];
  const trigger = topTriggers(events)[0];
  const peak = [...periods(events)].sort((a, b) => b.count - a.count)[0];
  const end = startOfDay(Date.now());
  const last = data.reflections[0];

  const pages = [
    <>
      <p>{shortDate(addDays(end, -6))} to {shortDate(end)}</p>
      <div className="hero-disc"><Disc rings={ringsFrom(events)} core={0.4} lustre /><span className="hero-disc__num">{t.resisted}</span></div>
      <h1>{t.resisted === 1 ? 'urge you let pass.' : 'urges you let pass.'}</h1>
      <p>Out of {t.urges} you noticed. The seven days before: {before.resisted} of {before.urges}.</p>
    </>,
    <>
      <h1>Where it was hard</h1>
      {most && <p className="story"><b>{most.name}</b> pulled most often, {most.count} times.</p>}
      {hardest ? <p className="story">You gave in most to <b>{hardest.name.toLowerCase()}</b>. That’s information, not a verdict.</p> : <p className="story">No slips recorded this week.</p>}
      {peak?.count > 0 && <p className="story">The crowded hours were <b>{peak.name.toLowerCase()}</b>{trigger ? <>, and <b>{trigger.name.toLowerCase()}</b> was the usual spark</> : null}.</p>}
    </>,
    <>
      <h1>What held</h1>
      {help ? <p className="story"><b>{help.name}</b> helped {help.count} {help.count === 1 ? 'time' : 'times'}. Keep it close.</p> : <p className="story">You haven’t named what helped yet. Next time, add it after recording.</p>}
      <p className="story">{t.resisted >= before.resisted ? 'You held on at least as often as the week before.' : 'Fewer rings than the week before. The earlier ones are still yours.'}</p>
    </>,
    <>
      <h1>In your own words</h1>
      <p>What do you want to remember about this week?</p>
      <textarea className="input" rows={5} value={text} aria-label="Weekly reflection" placeholder="One line is enough" onChange={(e) => setText(e.target.value)} />
      {last && <p className="story story--past">Last time you wrote: “{last.text}”</p>}
    </>,
  ];
  const final = page === pages.length - 1;

  return (
    <div className="review">
      <header>
        <ol className="review__steps" aria-label={`Page ${page + 1} of ${pages.length}`}>{pages.map((_, i) => <li key={i} className={i <= page ? 'is-on' : ''} />)}</ol>
        <IconButton icon="close" label="Close review" onClick={nav.close} />
      </header>
      <div className="review__page scroll" key={page}>{pages[page]}</div>
      <footer>
        {page > 0 && <button type="button" className="btn btn--ghost" onClick={() => setPage(page - 1)}>Back</button>}
        <button type="button" className="btn btn--light" onClick={() => {
          if (!final) return setPage(page + 1);
          if (text.trim()) dispatch({ type: 'reflect', text: text.trim() });
          nav.close();
          nav.notify({ message: text.trim() ? 'Reflection saved.' : 'Review finished.' });
        }}>{final ? (text.trim() ? 'Save reflection' : 'Finish') : 'Continue'}</button>
      </footer>
    </div>
  );
}
