import { LocalNotifications } from '@capacitor/local-notifications';
import { isNative } from './platform';
import { PLAN_ID_BASE, QUICK_ACTIONS, REMINDER_IDS, type Opens, type Reminder } from './reminders';

export type Permission = 'granted' | 'denied' | 'unsupported';

export async function notificationPermission(ask: boolean): Promise<Permission> {
  if (!isNative()) return 'unsupported';
  let { display } = await LocalNotifications.checkPermissions();
  if (ask && display !== 'granted') ({ display } = await LocalNotifications.requestPermissions());
  return display === 'granted' ? 'granted' : 'denied';
}

let queue: Promise<unknown> = Promise.resolve();

/** Replaces whatever is scheduled with the plan, one replacement at a time. */
export function applyReminders(plan: Reminder[]): Promise<void> {
  const next = queue.then(() => replace(plan));
  queue = next.catch(() => {});
  return next;
}

// Reminders need no exact alarms: a few minutes' drift is fine.
async function replace(plan: Reminder[]): Promise<void> {
  if (!isNative()) return;
  // Clear every id Mettle has ever used, including planned-session nudges that no longer exist.
  const { notifications } = await LocalNotifications.getPending();
  const ids = [...Object.values<number>(REMINDER_IDS), ...notifications.map((n) => n.id).filter((id) => id >= PLAN_ID_BASE)];
  await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) });
  if (!plan.some((r) => r.pinned)) await LocalNotifications.removeDeliveredNotificationsById({ ids: [REMINDER_IDS.quick] });
  if (!plan.length || (await notificationPermission(false)) !== 'granted') return;
  await LocalNotifications.createChannel({ id: 'reminders', name: 'Reminders', importance: 3 });
  // The pinned buttons are re-posted whenever the app is opened, so they must never make a sound.
  await LocalNotifications.createChannel({ id: 'quick', name: 'Quick record', importance: 2 });
  await LocalNotifications.registerActionTypes({
    types: [{ id: QUICK_ACTIONS, actions: [{ id: 'resisted', title: 'Resisted' }, { id: 'gave-in', title: 'Gave in' }] }],
  });
  await LocalNotifications.schedule({
    notifications: plan.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      extra: { opens: r.opens, planId: r.planId },
      channelId: r.pinned ? 'quick' : 'reminders',
      ...(r.on && { schedule: { on: r.on, allowWhileIdle: true } }),
      ...(r.at && { schedule: { at: new Date(r.at), allowWhileIdle: true } }),
      ...(r.pinned && { actionTypeId: QUICK_ACTIONS, ongoing: true, autoCancel: false }),
    })),
  });
}

export interface Tap { actionId: string; opens: Opens; planId?: string }

export function onNotificationTap(handle: (tap: Tap) => void): () => void {
  if (!isNative()) return () => {};
  const listener = LocalNotifications.addListener('localNotificationActionPerformed', ({ actionId, notification }) => {
    handle({ actionId, opens: notification.extra?.opens ?? 'today', planId: notification.extra?.planId });
  });
  return () => void listener.then((l) => l.remove());
}
