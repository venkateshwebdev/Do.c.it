import type { Entry, LifeState } from './types';

export const LOCKABLE_SECTIONS = [
  { target: 'money', label: 'Money' },
  { target: 'journal', label: 'Journal & wellbeing' },
  { target: 'fitness', label: 'Gym' },
  { target: 'focus', label: 'Focus' },
  { target: 'gaming', label: 'Games' },
  { target: 'habits', label: 'Habits' },
  { target: 'goals', label: 'Goals' },
  { target: 'calendar', label: 'Dot calendar' },
  { target: 'days-left', label: "What's left" },
];
export function validLocks(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    new Set(value).size === value.length &&
    value.every(
      (key) =>
        typeof key === 'string' &&
        (LOCKABLE_SECTIONS.some((s) => s.target === key) || /^tracker:.{1,199}$/.test(key)),
    )
  );
}
export function entrySections(entry: Pick<Entry, 'kind' | 'space' | 'trackerId'>): string[] {
  return [
    ...(entry.trackerId ? [`tracker:${entry.trackerId}`] : []),
    ...(['expense', 'income'].includes(entry.kind) || entry.space === 'money' ? ['money'] : []),
    ...(['journal', 'water', 'sleep'].includes(entry.kind) || entry.space === 'health'
      ? ['journal']
      : []),
    ...(entry.kind === 'workout' || entry.space === 'fitness' ? ['fitness'] : []),
    ...(entry.space === 'work' || entry.space === 'learning' ? ['focus'] : []),
    ...(entry.kind === 'game' || entry.space === 'gaming' ? ['gaming'] : []),
  ];
}
// UI projections never mutate the source snapshot. Locked data must not escape
// through a second page, command result, backup preview, widget, or share card.
export function privateState(state: LifeState, hidden: readonly string[]): LifeState {
  if (!hidden.length) return state;
  const blocked = new Set(hidden);
  const entries = state.entries.filter((e) => !entrySections(e).some((key) => blocked.has(key)));
  const goals = state.goals.filter(
    (g) =>
      !blocked.has('goals') &&
      !entrySections({ kind: 'activity', space: g.space }).some((key) => blocked.has(key)),
  );
  const allowedGoals = new Set(goals.map((g) => g.id));
  return {
    ...state,
    entries,
    profile: {
      ...state.profile,
      ...(blocked.has('money') ? { monthlyBudget: 0 } : {}),
      ...(blocked.has('days-left') ? { lifeHorizon: undefined } : {}),
    },
    habits: blocked.has('habits') ? [] : state.habits,
    calendarDays: blocked.has('calendar')
      ? []
      : state.calendarDays.map((d) =>
          blocked.has('habits') ? { ...d, includeHabits: false, habits: [] } : d,
        ),
    goals,
    countdowns: state.countdowns.filter(
      (c) =>
        !blocked.has('days-left') &&
        !c.pins.some((p) => blocked.has(p.target)) &&
        (c.source !== 'goal' || allowedGoals.has(c.goalId || '')),
    ),
    workouts: blocked.has('fitness') ? [] : state.workouts,
    workoutPlans: blocked.has('fitness') ? [] : state.workoutPlans,
    customExercises: blocked.has('fitness') ? [] : state.customExercises,
    activeWorkoutId: blocked.has('fitness') ? null : state.activeWorkoutId,
    timer:
      state.timer &&
      entrySections({ kind: 'activity', space: state.timer.space }).some((key) => blocked.has(key))
        ? null
        : state.timer,
    // Copilot conversations and comparisons may quote records from any section.
    messages: [],
    guilt: { ...state.guilt, rivals: [] },
  };
}
export function routeLocks(path: string, locks: readonly string[]) {
  const clean = path.split('?')[0];
  if (clean === '/settings') return [...locks];
  let decoded = '';
  try {
    decoded = decodeURIComponent(clean.slice(9));
  } catch {
    return [...locks];
  }
  const target = clean.startsWith('/tracker/') ? `tracker:${decoded}` : clean.slice(1);
  return locks.filter((key) => key === target);
}
