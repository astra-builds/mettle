import { App as NativeApp } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { useEffect, useMemo, useRef } from 'react';
import type { Writer } from '../data/writer';
import { SAVE_FAILED } from './events';
import { SessionAudio } from './SessionAudio';
import { useNav } from '../state/nav';
import { activeSession } from '../state/selectors';
import { useStore } from '../state/store';
import { useRecord } from '../state/useRecord';
import { applyReminders, onNotificationTap } from './notifications';
import { isNative } from './platform';
import { planReminders } from './reminders';

/** Joins the app to the phone: reminders, notification buttons, the back button and leaving the app. */
export function Bridge({ writer, lightBars }: { writer: Writer; lightBars: boolean }) {
  const { data } = useStore();
  const nav = useNav();
  const record = useRecord();
  const plan = useMemo(() => planReminders(data), [data]);
  const signature = JSON.stringify(plan);
  const live = useRef({ data, nav, record, plan });
  live.current = { data, nav, record, plan };

  const sync = useRef(() => {
    applyReminders(live.current.plan).catch((error) => console.error('Reminders could not be scheduled', error));
  });

  useEffect(() => sync.current(), [signature]);

  useEffect(() => {
    const warn = () => live.current.nav.notify({ message: 'That change isn’t saved yet. Check your phone has free space.', actionLabel: 'Retry', action: () => void writer.flush() });
    window.addEventListener(SAVE_FAILED, warn);
    return () => window.removeEventListener(SAVE_FAILED, warn);
  }, [writer]);

  useEffect(() => onNotificationTap(({ actionId, opens, planId }) => {
    const { data: d, nav: n } = live.current;
    if (!d.onboarded) return;
    n.setPhase('app');
    // Let the screen settle before acting on it.
    window.setTimeout(() => {
      if (actionId === 'resisted' || actionId === 'gave-in') live.current.record(actionId === 'resisted');
      else if (opens === 'journal') n.open({ type: 'journalForm' });
      else if (opens === 'review') n.open({ type: 'weeklyReview' });
      else if (opens === 'session' && activeSession(d)) n.open({ type: 'session' });
      else if (opens === 'plan' && !activeSession(d)) {
        const block = d.plans.find((p) => p.id === planId);
        if (block) n.open({ type: 'sessionStart', kind: block.kind, planId: block.id });
      }
      // Tapping can dismiss the pinned notification, so put it back.
      sync.current();
    }, 80);
  }), []);

  useEffect(() => {
    const leaving = () => { if (document.visibilityState === 'hidden') void writer.flush(); else sync.current(); };
    document.addEventListener('visibilitychange', leaving);
    if (!isNative()) return () => document.removeEventListener('visibilitychange', leaving);
    const back = NativeApp.addListener('backButton', () => {
      const n = live.current.nav;
      if (n.layers.some((l) => !l.leaving)) n.close();
      else if (n.phase === 'app' && n.tab !== 'today') n.go('today');
      else void writer.flush().then(() => NativeApp.exitApp());
    });
    return () => {
      document.removeEventListener('visibilitychange', leaving);
      void back.then((l) => l.remove());
    };
  }, [writer]);

  useEffect(() => {
    if (isNative()) void SystemBars.setStyle({ style: lightBars ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  }, [lightBars]);

  return <SessionAudio />;
}
