import type { Reminder } from '@/data/reminders';
export async function notificationPermission() {
  return false;
}
export async function requestNotifications() {
  return false;
}
export async function reconcileNotifications(_plan: Reminder[]) {}
export function listenNotifications(_open: (path: string) => void) {
  return () => {};
}
