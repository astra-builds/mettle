import { useNav, type Tab } from '../state/nav';
import { activeSession } from '../state/selectors';
import { useStore } from '../state/store';
import { SessionBanner } from '../screens/sessions/SessionBanner';
import { Icon } from './Icons';

const TABS: [Tab, string][] = [['today', 'Today'], ['activities', 'Activities'], ['sessions', 'Sessions'], ['journal', 'Journal'], ['insights', 'Insights']];

export function TabBar() {
  const nav = useNav();
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(([id, label]) => (
        <button key={id} type="button" aria-current={nav.tab === id ? 'page' : undefined} onClick={() => nav.go(id)}>
          <span><Icon name={id} /></span>{label}
        </button>
      ))}
    </nav>
  );
}

/** Away from Today, recording is still one reach away. */
export function Floating() {
  const nav = useNav();
  const { data } = useStore();
  if (nav.tab === 'today') return null;
  const live = nav.tab !== 'sessions' && activeSession(data);
  return (
    <div className="floating">
      {live && <SessionBanner compact />}
      <button type="button" className="fab" aria-label="Record a resisted urge" onClick={() => nav.open({ type: 'quickRecord' })}><i /></button>
    </div>
  );
}

export function ToastHost() {
  const { toast, notify } = useNav();
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className={`toast${toast.kind === 'reminder' ? ' toast--reminder' : ''}`}>
          {toast.kind === 'reminder' && <i className="toast__app" />}
          <p>{toast.kind === 'reminder' && <small>Mettle, now</small>}{toast.message}</p>
          {toast.actionLabel && <button type="button" onClick={() => { toast.action?.(); notify(null); }}>{toast.actionLabel}</button>}
        </div>
      )}
    </div>
  );
}
