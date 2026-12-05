import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { uid } from '../lib/time';

export type Tab = 'today' | 'activities' | 'sessions' | 'journal' | 'insights';

export type Screen =
  | { type: 'activity'; id: string }
  | { type: 'activityForm'; id?: string }
  | { type: 'history'; activityId?: string }
  | { type: 'eventEdit'; id?: string }
  | { type: 'sessionStart'; kind?: string }
  | { type: 'session' }
  | { type: 'sessionSummary'; id: string; fresh?: boolean }
  | { type: 'rideOut' }
  | { type: 'gaveIn' }
  | { type: 'quickRecord' }
  | { type: 'journalForm'; id?: string; prefill?: string }
  | { type: 'journalEntry'; id: string }
  | { type: 'weeklyReview' }
  | { type: 'rewardForm'; id?: string }
  | { type: 'settings' }
  | { type: 'reminders' }
  | { type: 'strategies' }
  | { type: 'dataPrivacy' }
  | { type: 'about' }
  | { type: 'phoneHome' }
  | { type: 'celebrate'; ids: string[] };

export interface Layer { key: string; screen: Screen; leaving?: boolean }
export type Phase = 'splash' | 'onboarding' | 'app';

export interface Toast { id: string; message: string; actionLabel?: string; action?: () => void; kind?: 'reminder' }

interface Nav {
  phase: Phase;
  tab: Tab;
  layers: Layer[];
  toast: Toast | null;
  trayId: string | null;
  setPhase: (p: Phase) => void;
  go: (t: Tab) => void;
  open: (s: Screen) => void;
  swap: (s: Screen) => void;
  close: () => void;
  reset: () => void;
  notify: (t: Omit<Toast, 'id'> | null) => void;
  setTray: (id: string | null) => void;
}

const Ctx = createContext<Nav | null>(null);
const EXIT_MS = 320;

export function NavProvider({ children }: { children: ReactNode }) {
  const startAt = new URLSearchParams(location.search).get('start');
  const [phase, setPhaseState] = useState<Phase>(startAt === 'app' ? 'app' : startAt === 'onboarding' ? 'onboarding' : 'splash');
  const [tab, setTab] = useState<Tab>('today');
  const [layers, setLayers] = useState<Layer[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [trayId, setTray] = useState<string | null>(null);

  const drop = useCallback(() => window.setTimeout(() => setLayers((l) => l.filter((x) => !x.leaving)), EXIT_MS), []);

  const open = useCallback((screen: Screen) => {
    setLayers((l) => [...l, { key: uid(), screen }]);
    if (screen.type !== 'celebrate') setTray(null);
  }, []);

  const close = useCallback(() => {
    setLayers((l) => {
      const top = [...l].reverse().find((x) => !x.leaving);
      return top ? l.map((x) => (x === top ? { ...x, leaving: true } : x)) : l;
    });
    drop();
  }, [drop]);

  const swap = useCallback((screen: Screen) => {
    setLayers((l) => [...l.slice(0, -1), { key: uid(), screen }]);
    setTray(null);
  }, []);

  const reset = useCallback(() => { setLayers([]); setTray(null); setToast(null); setTab('today'); }, []);
  const go = useCallback((t: Tab) => { setLayers([]); setTray(null); setTab(t); }, []);
  const setPhase = useCallback((p: Phase) => { reset(); setPhaseState(p); }, [reset]);
  const notify = useCallback((t: Omit<Toast, 'id'> | null) => setToast(t && { ...t, id: uid() }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.kind === 'reminder' ? 6500 : 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Escape and the Android back gesture close the top layer.
  const depth = layers.filter((l) => !l.leaving).length;
  const depthRef = useRef(depth);
  depthRef.current = depth;
  const armed = useRef(false);
  useEffect(() => {
    if (depth > 0 && !armed.current) { history.pushState({ mettle: true }, ''); armed.current = true; }
  }, [depth]);
  useEffect(() => {
    const onPop = () => {
      armed.current = false;
      if (depthRef.current > 0) close();
      if (depthRef.current > 1) { history.pushState({ mettle: true }, ''); armed.current = true; }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && depthRef.current > 0) close(); };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('keydown', onKey); };
  }, [close]);

  const value = useMemo(() => ({ phase, tab, layers, toast, trayId, setPhase, go, open, swap, close, reset, notify, setTray }),
    [phase, tab, layers, toast, trayId, setPhase, go, open, swap, close, reset, notify]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNav() {
  const value = useContext(Ctx);
  if (!value) throw new Error('useNav outside NavProvider');
  return value;
}
