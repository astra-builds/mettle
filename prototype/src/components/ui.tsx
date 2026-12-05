import type { ReactNode } from 'react';
import { Disc } from './Disc';
import { Icon, type IconName } from './Icons';
import { useNav } from '../state/nav';
import { intensityColor, INTENSITY } from '../lib/temper';
import { clock } from '../lib/time';
import type { Intensity, UrgeEvent } from '../state/types';

export function IconButton({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return <button type="button" className="icon-btn" aria-label={label} onClick={onClick}><Icon name={icon} /></button>;
}

/** A pushed page: back button, title, scrolling body, optional pinned footer. */
export function Page({ title, children, action, footer }: { title: string; children: ReactNode; action?: ReactNode; footer?: ReactNode }) {
  const { close } = useNav();
  return (
    <div className="page">
      <header className="bar">
        <IconButton icon="back" label="Back" onClick={close} />
        <h1 className="bar__title">{title}</h1>
        <span className="bar__action">{action}</span>
      </header>
      <div className="page__body scroll">{children}</div>
      {footer && <div className="page__footer">{footer}</div>}
    </div>
  );
}

export function TabHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <header className="tab-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {action}
    </header>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <div className="section__head"><h2>{title}</h2>{aside}</div>
      {children}
    </section>
  );
}

interface ChipsProps<T extends string | number> {
  label: string;
  options: { value: T; label: string; color?: string }[];
  selected: T[];
  onToggle: (value: T) => void;
  scroll?: boolean;
}

export function Chips<T extends string | number>({ label, options, selected, onToggle, scroll }: ChipsProps<T>) {
  return (
    <div className={`chips${scroll ? ' chips--scroll' : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={selected.includes(o.value)} onClick={() => onToggle(o.value)}>
          {o.color && <i className="swatch" style={{ background: o.color }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function IntensityPicker({ value, onChange }: { value?: Intensity; onChange: (v?: Intensity) => void }) {
  return (
    <div className="intensity" role="group" aria-label="How strong was it?">
      {([1, 2, 3, 4] as Intensity[]).map((i) => (
        <button key={i} type="button" aria-pressed={value === i} onClick={() => onChange(value === i ? undefined : i)}>
          <i style={{ background: INTENSITY[i].color }} />
          {INTENSITY[i].label}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  const index = options.findIndex(([v]) => v === value);
  return (
    <div className="segmented" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': index } as React.CSSProperties}>
      <span className="segmented__thumb" />
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="row row--toggle" onClick={() => onChange(!checked)}>
      <span className="row__text"><strong>{label}</strong>{hint && <small>{hint}</small>}</span>
      <span className="switch" />
    </button>
  );
}

export function LinkRow({ icon, title, hint, value, onClick }: { icon?: IconName; title: string; hint?: string; value?: string; onClick: () => void }) {
  return (
    <button type="button" className="row" onClick={onClick}>
      {icon && <span className="row__icon"><Icon name={icon} /></span>}
      <span className="row__text"><strong>{title}</strong>{hint && <small>{hint}</small>}</span>
      {value && <span className="row__value">{value}</span>}
      <Icon name="next" size={18} />
    </button>
  );
}

export function EventRow({ event, name, onClick }: { event: UrgeEvent; name: string; onClick: () => void }) {
  return (
    <button type="button" className="event" onClick={onClick}>
      <time>{clock(event.at)}</time>
      <i className={`event__mark${event.resisted ? '' : ' event__mark--slip'}`} style={{ '--c': intensityColor(event.intensity) } as React.CSSProperties} />
      <span className="row__text">
        <strong>{name}</strong>
        <small>
          {event.resisted ? 'Resisted' : 'Gave in'}
          {event.intensity ? `, ${INTENSITY[event.intensity].label.toLowerCase()}` : ''}
          {event.addedLater ? ', added later' : ''}
        </small>
        {event.note && <em>{event.note}</em>}
      </span>
    </button>
  );
}

export function Figures({ items }: { items: [string | number, string][] }) {
  return (
    <dl className="figures">
      {items.map(([n, label]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}
    </dl>
  );
}

export function Empty({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <div className="empty">
      <div className="empty__disc"><Disc rings={[]} core={0} lustre /></div>
      <h2>{title}</h2>
      <p>{body}</p>
      {action && <button type="button" className="btn btn--primary" onClick={onAction}>{action}</button>}
    </div>
  );
}

export function Skeleton({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div className="skeleton" role="status" aria-label={label}>
      <span className="skeleton__disc" />
      {Array.from({ length: rows }, (_, i) => <span key={i} className="skeleton__line" />)}
    </div>
  );
}
