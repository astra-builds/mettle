import { useEffect, useState } from 'react';
import { notificationPermission, type Permission } from './notifications';

/** Asks for permission only at the moment someone switches a notification on. */
export function useNotificationSetting() {
  const [permission, setPermission] = useState<Permission | null>(null);
  useEffect(() => { void notificationPermission(false).then(setPermission); }, []);
  const request = async (turningOn: boolean) => {
    if (turningOn) setPermission(await notificationPermission(true));
  };
  const notice = permission === 'unsupported' ? 'Notifications arrive in the Android app. Your choices here are saved.'
    : permission === 'denied' ? 'Android is blocking Mettle’s notifications. Allow them in your phone’s settings and they’ll start.'
      : null;
  return { request, notice };
}
