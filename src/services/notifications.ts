import * as Notifications from 'expo-notifications';
import {
  IosAuthorizationStatus,
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';
import { Platform } from 'react-native';
import type { Reminder } from '@/data/reminders';
const CHANNEL = 'docit-gentle-reminders';
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
export async function notificationPermission() {
  const permission = await Notifications.getPermissionsAsync();
  return permission.granted || permission.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}
export async function requestNotifications() {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Gentle reminders',
      importance: AndroidImportance.DEFAULT,
      sound: null,
      enableVibrate: false,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
  const permission = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: false, allowBadge: false },
  });
  return permission.granted || permission.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}
// Reconcile only our own identifiers. Serialized by DeviceProvider so an older
// snapshot cannot overwrite a newer timer cancellation or preference change.
export async function reconcileNotifications(plan: Reminder[]) {
  const allowed = await notificationPermission();
  const wanted = new Map((allowed ? plan : []).map((item) => [item.id, item]));
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  for (const scheduled of existing.filter((n) => n.identifier.startsWith('docit:'))) {
    const next = wanted.get(scheduled.identifier);
    if (
      next &&
      scheduled.content.data?.at === next.at &&
      scheduled.content.data?.path === next.path
    ) {
      wanted.delete(next.id);
      continue;
    }
    await Notifications.cancelScheduledNotificationAsync(scheduled.identifier);
  }
  for (const item of wanted.values()) {
    if (item.at <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: {
        title: item.title,
        body: item.body,
        sound: false,
        data: { at: item.at, path: item.path },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(item.at),
        channelId: CHANNEL,
      },
    });
  }
}
export function listenNotifications(open: (path: string) => void) {
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (!response || !response.notification.request.identifier.startsWith('docit:')) return;
    const path = response.notification.request.content.data?.path;
    if (
      typeof path === 'string' &&
      ['/notifications', '/focus', '/gaming', '/fitness'].includes(path)
    ) {
      open(path);
      Notifications.clearLastNotificationResponse();
    }
  };
  const listener = Notifications.addNotificationResponseReceivedListener(handle);
  handle(Notifications.getLastNotificationResponse());
  return () => listener.remove();
}
