import { useState } from 'react';
import { Empty, Figures, IconButton, Section, Segmented, TabHeader } from '../../components/ui';
import { clock, duration, relativeDay, startOfWeek } from '../../lib/time';
import { useNav } from '../../state/nav';
import { activeSession, sessionEvents, sessionMs, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { SessionKind } from '../../state/types';
import { Plan } from './Plan';
import { SessionBanner } from './SessionBanner';
import { Timeline } from './Timeline';

export const KINDS: { kind: SessionKind; line: string; minutes: number }[] = [
  { kind: 'Studying', line: 'One block, one subject', minutes: 60 },
  { kind: 'Working', line: 'Deep work without detours', minutes: 45 },
  { kind: 'Reading', line: 'Stay inside the page', minutes: 25 },
  { kind: 'Exercising', line: 'Finish what you started', minutes: 45 },
  { kind: 'Winding down', line: 'Screens away before sleep', minutes: 30 },
];

type View = 'start' | 'plan' | 'past';

export function Sessions() {
  const { data } = useStore();
  const nav = useNav();
  const [view, setView] = useState<View>('start');
  const live = activeSession(data);
  const past = data.sessions.filter((s) => s.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const week = past.filter((s) => s.startedAt >= startOfWeek(Date.now()));
  const start = (kind?: string) => nav.open({ type: 'sessionStart', kind });

  return (
    <div className="tab scroll">
      <TabHeader title="Sessions" sub="A stretch of time you want to protect" action={!live && view !== 'plan' && <IconButton icon="plus" label="Start a session" onClick={() => start()} />} />
      <Segmented label="Sessions" value={view} onChange={setView} options={[['start', 'Start'], ['plan', 'Plan'], ['past', 'Past']]} />
      {view === 'start' && (live ? <SessionBanner /> : (
        <div className="kinds">
          {KINDS.map((k) => (
            <button key={k.kind} type="button" onClick={() => start(k.kind)}>
              <strong>{k.kind}</strong><small>{k.line}</small><span>{k.minutes} min</span>
            </button>
          ))}
        </div>
      ))}
      {view === 'plan' && <Plan />}
      {view === 'past' && (past.length === 0 ? (
        <Empty title="No sessions yet" body="Start one from the first tab. Even ten quiet minutes makes a first entry, and you can still record urges without a session." />
      ) : (
        <>
          <Section title="This week">
            <Figures items={[[week.length, week.length === 1 ? 'Session' : 'Sessions'], [duration(week.reduce((a, s) => a + sessionMs(s), 0)), 'Time held'], [week.reduce((a, s) => a + totals(sessionEvents(data, s.id)).resisted, 0), 'Resisted']]} />
          </Section>
          <Section title="Earlier">
            <div className="stack">
              {past.map((s) => {
                const events = sessionEvents(data, s.id);
                const t = totals(events);
                return (
                  <button key={s.id} type="button" className="past" onClick={() => nav.open({ type: 'sessionSummary', id: s.id })}>
                    <span className="past__head"><strong>{s.kind}</strong><span>{duration(sessionMs(s))}</span></span>
                    <small>{relativeDay(s.startedAt)} at {clock(s.startedAt)}</small>
                    <Timeline session={s} events={events} />
                    <small>{t.urges ? `${t.resisted} of ${t.urges} urges resisted` : 'No urges recorded'}</small>
                  </button>
                );
              })}
            </div>
          </Section>
        </>
      ))}
    </div>
  );
}
