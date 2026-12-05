import { useState } from 'react';
import { Chips, Empty, EventRow, IconButton, Page } from '../../components/ui';
import { relativeDay, startOfDay } from '../../lib/time';
import { useNav } from '../../state/nav';
import { activityName, liveActivities, totals } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { UrgeEvent } from '../../state/types';

export function History({ activityId }: { activityId?: string }) {
  const { data } = useStore();
  const nav = useNav();
  const [filter, setFilter] = useState(activityId ?? 'all');
  const [days, setDays] = useState(10);
  const groups = new Map<number, UrgeEvent[]>();
  [...data.events].reverse().filter((e) => filter === 'all' || e.activityId === filter).forEach((e) => {
    const key = startOfDay(e.at);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  });
  const list = [...groups];

  return (
    <Page title="History" action={<IconButton icon="plus" label="Add one you missed" onClick={() => nav.open({ type: 'eventEdit' })} />}>
      <Chips scroll label="Filter by activity" options={[{ value: 'all', label: 'Everything' }, ...liveActivities(data).map((a) => ({ value: a.id, label: a.name }))]} selected={[filter]} onToggle={setFilter} />
      {list.length === 0 && <Empty title="No records yet" body="Each urge you record appears here with its time, so you can correct it later." action="Add one you missed" onAction={() => nav.open({ type: 'eventEdit' })} />}
      {list.slice(0, days).map(([day, events]) => {
        const t = totals(events);
        return (
          <section key={day} className="day">
            <h2>{relativeDay(day)}</h2>
            <p className="muted">{t.resisted} resisted, {t.gaveIn} gave in</p>
            <div className="events">
              {events.map((e) => <EventRow key={e.id} event={e} name={activityName(data, e.activityId)} onClick={() => nav.open({ type: 'eventEdit', id: e.id })} />)}
            </div>
          </section>
        );
      })}
      {list.length > days && <button type="button" className="btn btn--quiet btn--block" onClick={() => setDays(days + 14)}>Show earlier days</button>}
    </Page>
  );
}
