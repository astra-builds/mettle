import { useState } from 'react';
import { Disc } from '../../components/Disc';
import { Icon } from '../../components/Icons';
import { ringsFrom } from '../../components/discPaint';
import { Chips, EventRow, IconButton, Section } from '../../components/ui';
import { clock, greeting, longDate, plural, startOfDay } from '../../lib/time';
import { dueBlock } from '../../plan/plan';
import { useNav } from '../../state/nav';
import { activeSession, activityName, insights, MIN_FOR_PATTERNS, trackable, today, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import { useRecord } from '../../state/useRecord';
import { SessionBanner } from '../sessions/SessionBanner';
import { Yesterday } from './Yesterday';
import { useNow } from '../sessions/useNow';

export function Today() {
  const { data, dispatch } = useStore();
  const nav = useNav();
  const record = useRecord();
  useNow(30_000);
  const [ripples, setRipples] = useState<number[]>([]);
  const events = today(data.events);
  const t = totals(events);
  const activities = trackable(data);
  const selected = activities.find((a) => a.id === data.selectedActivityId);
  const dayStart = startOfDay(Date.now());
  const quiet = data.checkins.some((c) => c.day === dayStart && c.kind === 'quiet');
  const due = dueBlock(data);
  const insight = data.events.length >= MIN_FOR_PATTERNS ? insights(data)[0] : undefined;

  const strike = () => {
    if (!record(true)) return;
    const key = Date.now();
    setRipples((r) => [...r, key]);
    window.setTimeout(() => setRipples((r) => r.filter((x) => x !== key)), 1500);
  };

  return (
    <div className="tab scroll today">
      <header className="today__head">
        <div>
          <p className="muted">{longDate(Date.now())}</p>
          <h1>{greeting()}{data.name ? `, ${data.name}` : ''}</h1>
        </div>
        <IconButton icon="settings" label="Settings" onClick={() => nav.open({ type: 'settings' })} />
      </header>

      <div className="forge">
        {ripples.map((r) => <span key={r} className="forge__ripple" />)}
        <button
          type="button"
          className="forge__disc"
          onClick={strike}
          aria-label={`Record a resisted urge${selected ? ` for ${selected.name}` : ''}. ${t.resisted} resisted today.`}
        >
          <Disc rings={ringsFrom(events)} lustre />
          <span className="forge__core" aria-live="polite">
            <b key={t.resisted}>{t.resisted}</b>
            <span>resisted today</span>
          </span>
        </button>
      </div>

      <div className="forge__note">
        <p className="forge__hint">
          {quiet && events.length === 0 ? 'A quiet day, noted. That counts too.' : events.length === 0 ? 'Nothing yet today, and that’s fine. Tap the disc when you let one pass.' : 'Tap the disc each time you let an urge pass.'}
        </p>
        {events.length === 0 && activities.length > 0 && (quiet
          ? <button type="button" className="link" onClick={() => dispatch({ type: 'checkin/clear', day: dayStart })}>Undo</button>
          : <button type="button" className="link" onClick={() => dispatch({ type: 'checkin/set', checkin: { day: dayStart, kind: 'quiet' } })}>Nothing came up today</button>)}
      </div>

      {activities.length > 0 ? (
        <Chips
          scroll
          label="Recording for"
          options={activities.map((a) => ({ value: a.id, label: a.name }))}
          selected={[data.selectedActivityId]}
          onToggle={(id) => dispatch({ type: 'activity/select', id })}
        />
      ) : (
        <div className="center"><button type="button" className="btn btn--primary" onClick={() => nav.open({ type: 'activityForm' })}>Add your first activity</button></div>
      )}

      <div className="pair">
        <button type="button" className="tile" onClick={() => nav.open({ type: 'rideOut' })}>
          <Icon name="wave" />
          <strong>Ride one out</strong>
          <small>For an urge that’s here now</small>
        </button>
        <button type="button" className="tile" onClick={() => nav.open({ type: 'gaveIn' })}>
          <Icon name="leaf" />
          <strong>I gave in</strong>
          <small>Note it honestly, no penalty</small>
        </button>
      </div>

      {events.length > 0 && (
        <p className="tally">
          <span><b>{t.urges}</b> {t.urges === 1 ? 'urge' : 'urges'}</span>
          <span><b>{t.resisted}</b> resisted</span>
          <span><b>{t.gaveIn}</b> gave in</span>
        </p>
      )}

      <Yesterday />

      {activeSession(data) ? <SessionBanner /> : due ? (
        <button type="button" className={`invite invite--due`} onClick={() => nav.open({ type: 'sessionStart', kind: due.block.kind, planId: due.block.id })}>
          <span className="invite__icon"><Icon name="play" size={18} /></span>
          <span className="row__text">
            <strong>{due.block.kind} is planned for {clock(due.start)}</strong>
            <small>{due.block.strategy ? `If it pulls: ${due.block.strategy}` : `${due.block.minutes} minutes, set aside by you`}</small>
          </span>
        </button>
      ) : (
        <button type="button" className="invite" onClick={() => nav.open({ type: 'sessionStart' })}>
          <span className="invite__icon"><Icon name="play" size={18} /></span>
          <span className="row__text"><strong>Start a session</strong><small>Study, work or wind down with a quiet timer</small></span>
        </button>
      )}

      <Section title="Earlier today" aside={<button type="button" className="link" onClick={() => nav.open({ type: 'history' })}>All history</button>}>
        {events.length === 0 && <p className="muted">Your first record of the day will appear here.</p>}
        <div className="events">
          {[...events].reverse().slice(0, 4).map((e) => (
            <EventRow key={e.id} event={e} name={activityName(data, e.activityId)} onClick={() => nav.open({ type: 'eventEdit', id: e.id })} />
          ))}
        </div>
        {events.length > 4 && <p className="muted">and {plural(events.length - 4, 'earlier record')}</p>}
        <button type="button" className="link" onClick={() => nav.open({ type: 'eventEdit' })}>Add one you missed</button>
      </Section>

      {insight && (
        <button type="button" className="noticed" onClick={() => nav.go('insights')}>
          <small>Something your record shows</small>
          <strong>{insight.title}</strong>
          <span>{insight.body}</span>
        </button>
      )}
    </div>
  );
}
