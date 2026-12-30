import type { LifeState } from './types';
import { calendarDate, offsetDay } from './calendar';
import { dayKey } from '../lib/format';

export type DevicePreferences = {
  notifications: boolean;
  deadlines: boolean;
  timers: boolean;
  rest: boolean;
  widgets: boolean;
};
export const defaultDevicePreferences: DevicePreferences = {
  notifications: false,
  deadlines: true,
  timers: true,
  rest: false,
  widgets: false,
};
export function parseDevicePreferences(raw: string | null): DevicePreferences {
  if (!raw) return { ...defaultDevicePreferences };
  const value = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Device preferences are invalid.');
  const result = { ...defaultDevicePreferences };
  for (const key of Object.keys(result) as (keyof DevicePreferences)[]) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean')
      throw new Error('Device preferences are invalid.');
    if (value[key] !== undefined) result[key] = value[key];
  }
  return result;
}
export type RestReminder = { until: number; workoutId: string } | null;
export type Reminder = {
  id: string;
  at: number;
  title: string;
  body: string;
  path: string;
  kind: 'deadline' | 'timer' | 'rest';
  items: string[];
  dueDay?: string;
};
export function planReminders(
  state: LifeState,
  preferences: DevicePreferences,
  now = Date.now(),
  rest: RestReminder = null,
  includeDueDeadlines = false,
): Reminder[] {
  if (!preferences.notifications) return [];
  const today = dayKey(new Date(now));
  const horizon = offsetDay(today, 30);
  const result: Reminder[] = [];
  if (preferences.deadlines) {
    const grouped = new Map<string, { at: number; items: string[] }>();
    const deadlines = [
      ...state.goals
        .filter((g) => g.current < g.target)
        .map((g) => ({ title: g.title, day: dayKey(g.deadline) })),
      ...state.countdowns
        .filter((c) => c.source === 'custom' && (c.target === 0 || c.current < c.target))
        .map((c) => ({ title: c.title, day: c.endDate })),
    ];
    for (const deadline of deadlines) {
      if (deadline.day < today || deadline.day > horizon) continue;
      // One quiet digest the evening before. Never replay a past reminder.
      const sendDay = offsetDay(deadline.day, -1);
      if (!includeDueDeadlines && sendDay < today) continue;
      const date = calendarDate(sendDay);
      date.setHours(18, 0, 0, 0);
      if (!includeDueDeadlines && date.getTime() <= now) continue;
      const group = grouped.get(sendDay) || { at: date.getTime(), items: [] };
      group.items.push(deadline.title);
      grouped.set(sendDay, group);
    }
    for (const [day, group] of grouped)
      result.push({
        id: `docit:deadline:${day}`,
        at: group.at,
        title: 'A little room for what matters.',
        body: 'You have a deadline approaching. Open Doc.it when you have a moment.',
        path: '/notifications',
        kind: 'deadline',
        items: group.items,
        dueDay: offsetDay(day, 1),
      });
  }
  const timer = state.timer;
  if (preferences.timers && timer && !timer.paused && timer.targetMinutes > 0) {
    const at = timer.startedAt + (timer.targetMinutes * 60 - timer.accumulated) * 1000;
    if (at > now)
      result.push({
        id: 'docit:timer',
        at,
        title: 'Your planned time is complete.',
        body: 'Take a breath. Open Doc.it to finish or keep going.',
        path: timer.space === 'gaming' ? '/gaming' : '/focus',
        kind: 'timer',
        items: ['Session target reached'],
      });
  }
  if (preferences.rest && rest && rest.until > now && state.activeWorkoutId === rest.workoutId) {
    result.push({
      id: 'docit:rest',
      at: rest.until,
      title: 'Ready for your next set?',
      body: 'Your rest timer has finished.',
      path: '/fitness',
      kind: 'rest',
      items: ['Rest timer finished'],
    });
  }
  return result.sort((a, b) => a.at - b.at).slice(0, 40);
}
