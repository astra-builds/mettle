import { useState } from 'react';
import { IconButton, Page } from '../../components/ui';
import { plural } from '../../lib/time';
import { useStore } from '../../state/store';

export function Strategies() {
  const { data, dispatch } = useStore();
  const [text, setText] = useState('');
  const used = (name: string) => data.events.filter((e) => e.strategy === name).length;
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const name = text.trim();
    if (name && !data.strategies.includes(name)) dispatch({ type: 'strategies', list: [...data.strategies, name] });
    setText('');
  };

  return (
    <Page title="Strategies">
      <p className="lede">Your own list of things that help. They appear when you ride out an urge and after you record one.</p>
      <ul className="group">
        {data.strategies.map((s) => (
          <li key={s} className="row">
            <span className="row__text"><strong>{s}</strong><small>{used(s) ? `Helped ${plural(used(s), 'time')}` : 'Not yet used'}</small></span>
            <IconButton icon="trash" label={`Remove ${s}`} onClick={() => dispatch({ type: 'strategies', list: data.strategies.filter((x) => x !== s) })} />
          </li>
        ))}
        {data.strategies.length === 0 && <li className="row"><span className="row__text"><small>Nothing here yet. What has worked before, even once?</small></span></li>}
      </ul>
      <form className="adder" onSubmit={add}>
        <input className="input" aria-label="New strategy" placeholder="e.g. Drink a glass of water" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn btn--primary" disabled={!text.trim()}>Add</button>
      </form>
    </Page>
  );
}
