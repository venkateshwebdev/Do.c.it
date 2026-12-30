import type { CalendarDay, CalendarHabit, DailyGoal, Habit, LifeState } from './types';
import { dayKey, uid } from '../lib/format';

// Work with local calendar dates at noon; never parse YYYY-MM-DD as UTC or add 24h.
export function calendarDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(2000, 0, 1, 12);
  date.setFullYear(year, month - 1, day);
  return date;
}
export function validDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = calendarDate(value);
  return (
    !Number.isNaN(date.getTime()) &&
    dayKey(date) === value &&
    date.getFullYear() >= 1900 &&
    date.getFullYear() <= 9999
  );
}
export function offsetDay(date: string, delta: number) {
  const result = calendarDate(date);
  result.setDate(result.getDate() + delta);
  return dayKey(result);
}
export function monthDays(year: number, month: number): (string | null)[] {
  const first = new Date(year, month, 1, 12);
  const count = new Date(year, month + 1, 0, 12).getDate();
  const start = (first.getDay() + 6) % 7;
  return [
    ...Array.from({ length: start }, () => null),
    ...Array.from({ length: count }, (_, i) => dayKey(new Date(year, month, i + 1, 12))),
  ];
}
export type DotStatus = 'empty' | 'planned' | 'pending' | 'partial' | 'complete';
export function resolveDay(state: LifeState, date: string, today = dayKey()): CalendarDay {
  const saved = state.calendarDays?.find((d) => d.date === date);
  const habits: CalendarHabit[] =
    date < today && saved?.habits
      ? saved.habits
      : state.habits
          .filter((h) => dayKey(h.createdAt) <= date)
          .map((h) => ({
            id: h.id,
            title: h.title,
            target: h.target,
            done: date <= today && h.completions.includes(date),
          }));
  return { date, includeHabits: saved?.includeHabits ?? true, goals: saved?.goals || [], habits };
}
export function dayProgress(state: LifeState, date: string, today = dayKey()) {
  const day = resolveDay(state, date, today);
  const items = [...day.goals, ...(day.includeHabits ? day.habits || [] : [])];
  const total = items.length;
  const done = date > today ? 0 : items.filter((item) => item.done).length;
  const status: DotStatus =
    date > today
      ? 'planned'
      : !total
        ? 'empty'
        : done === total
          ? 'complete'
          : done
            ? 'partial'
            : 'pending';
  return { day, total, done, status };
}
function putDay(state: LifeState, day: CalendarDay): LifeState {
  return {
    ...state,
    calendarDays: [...(state.calendarDays || []).filter((d) => d.date !== day.date), day].sort(
      (a, b) => a.date.localeCompare(b.date),
    ),
  };
}
function capturedDay(state: LifeState, date: string, today: string): CalendarDay {
  const day = resolveDay(state, date, today);
  return date > today ? { date, includeHabits: day.includeHabits, goals: day.goals } : day;
}
export function saveDailyGoal(
  state: LifeState,
  date: string,
  title: string,
  id?: string,
  today = dayKey(),
): LifeState {
  const name = title.trim();
  if (!validDayKey(date) || !name || name.length > 120) return state;
  const day = capturedDay(state, date, today);
  if (id && !day.goals.some((g) => g.id === id)) return state;
  if (!id && day.goals.length >= 100) return state;
  const goal: DailyGoal = {
    id: id || uid(),
    title: name,
    done: day.goals.find((g) => g.id === id)?.done || false,
  };
  return putDay(state, {
    ...day,
    goals: id ? day.goals.map((g) => (g.id === id ? goal : g)) : [...day.goals, goal],
  });
}
export function toggleDailyGoal(
  state: LifeState,
  date: string,
  id: string,
  today = dayKey(),
): LifeState {
  if (!validDayKey(date) || date > today) return state;
  const day = capturedDay(state, date, today);
  if (!day.goals.some((g) => g.id === id)) return state;
  return putDay(state, {
    ...day,
    goals: day.goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
  });
}
export function removeDailyGoal(
  state: LifeState,
  date: string,
  id: string,
  today = dayKey(),
): LifeState {
  if (!validDayKey(date)) return state;
  const day = capturedDay(state, date, today);
  if (!day.goals.some((g) => g.id === id)) return state;
  return putDay(state, { ...day, goals: day.goals.filter((g) => g.id !== id) });
}
export function setDayHabits(
  state: LifeState,
  date: string,
  includeHabits: boolean,
  today = dayKey(),
): LifeState {
  if (!validDayKey(date)) return state;
  return putDay(state, { ...capturedDay(state, date, today), includeHabits });
}
export function toggleDayHabit(
  state: LifeState,
  id: string,
  date: string,
  today = dayKey(),
): LifeState {
  if (!validDayKey(date) || date > today) return state;
  const day = capturedDay(state, date, today);
  const habit = day.habits?.find((h) => h.id === id);
  if (!habit) return state;
  const done = !habit.done;
  const next = {
    ...state,
    habits: state.habits.map((h) =>
      h.id === id
        ? {
            ...h,
            completions: done
              ? [...new Set([...h.completions, date])]
              : h.completions.filter((d) => d !== date),
          }
        : h,
    ),
  };
  return putDay(next, {
    ...day,
    habits: day.habits?.map((h) => (h.id === id ? { ...h, done } : h)),
  });
}
// Capture existing progress before a habit is renamed/deleted/added. Later habit
// definitions must not change which tasks earned an earlier day's filled dot.
function preservePastDays(state: LifeState, today: string) {
  const dates = new Set([
    ...(state.calendarDays || []).map((d) => d.date),
    ...state.habits.flatMap((h) => h.completions),
  ]);
  let next = state;
  for (const date of dates)
    if (
      date < today &&
      validDayKey(date) &&
      !next.calendarDays?.find((d) => d.date === date)?.habits
    )
      next = putDay(next, resolveDay(state, date, today));
  return next;
}
export function saveHabit(state: LifeState, habit: Habit, today = dayKey()) {
  const kept = preservePastDays(state, today);
  const next = {
    ...kept,
    habits: state.habits.some((h) => h.id === habit.id)
      ? state.habits.map((h) => (h.id === habit.id ? habit : h))
      : [...state.habits, habit],
  };
  return putDay(next, resolveDay(next, today, today));
}
export function removeHabit(state: LifeState, id: string, today = dayKey()) {
  if (!state.habits.some((h) => h.id === id)) return state;
  const kept = preservePastDays(state, today);
  const next = { ...kept, habits: state.habits.filter((h) => h.id !== id) };
  return putDay(next, resolveDay(next, today, today));
}
export function dotStreak(state: LifeState, today = dayKey()) {
  let date = dayProgress(state, today, today).status === 'complete' ? today : offsetDay(today, -1);
  let count = 0;
  // Bound by the finite range of actual data, not arbitrary empty calendar years.
  const dates = [
    ...(state.calendarDays || []).map((d) => d.date),
    ...state.habits.flatMap((h) => h.completions),
  ];
  const earliest = dates.sort()[0];
  while (earliest && date >= earliest && dayProgress(state, date, today).status === 'complete') {
    count++;
    date = offsetDay(date, -1);
  }
  return count;
}
// BACKEND: sync each calendar day as a user-owned date record with stable goal IDs.
// Keep past habit snapshots and local-date keys; never rebuild them from today's list.
