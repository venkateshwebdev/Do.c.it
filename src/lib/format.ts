import type { Entry, LifeState } from '../data/types';
export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export function dayKey(date: Date | string = new Date()): string {
  // Date-only deadlines are calendar dates, not UTC instants.
  const d =
    typeof date === 'string'
      ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T12:00:00` : date)
      : date;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function shiftedDay(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
}
export const isToday = (at: string) => dayKey(at) === dayKey();
export function duration(seconds: number) {
  const n = Math.max(0, Math.round(seconds));
  const m = Math.floor(n / 60);
  const s = n % 60;
  if (m === 0) return `${s}s`;
  return `${m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`}${s ? ` ${s}s` : ''}`;
}
export function clockTime(seconds: number) {
  const n = Math.max(0, Math.floor(seconds));
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}
export function money(amount: number, currency: LifeState['profile']['currency'] = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
export const time = (at: string) =>
  new Date(at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
export function timerSeconds(timer: LifeState['timer'], now = Date.now()) {
  return timer
    ? timer.accumulated + (timer.paused ? 0 : Math.max(0, (now - timer.startedAt) / 1000))
    : 0;
}
export function streak(completions: string[], now = new Date()) {
  let count = 0;
  const d = new Date(now);
  if (!completions.includes(dayKey(d))) d.setDate(d.getDate() - 1);
  while (completions.includes(dayKey(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
export function entryIcon(entry: Entry) {
  return {
    expense: 'wallet',
    income: 'arrow-down',
    workout: 'dumbbell',
    journal: 'book',
    water: 'drop',
    sleep: 'moon',
    game: 'game',
    custom: 'layers',
    activity: entry.space === 'work' ? 'briefcase' : 'clock',
  }[entry.kind];
}
export const sumDuration = (entries: Entry[]) =>
  entries.reduce((sum, e) => sum + (e.duration || 0), 0);
export function monthEntries(entries: Entry[]) {
  const now = new Date();
  return entries.filter((e) => {
    const d = new Date(e.at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
}
