import type { Countdown, LifeState } from './types';
import { validDayKey, calendarDate, monthDays } from './calendar';
import { horizonDay } from './days-left';
import { SECTIONS, tabOptions } from './navigation';
import { dayKey } from '../lib/format';

const ordinal = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date) / 86400000;
};
export function countdownProgress(start: string, end: string, today = dayKey()) {
  const total = Math.max(1, ordinal(end) - ordinal(start) + 1);
  const elapsed = Math.max(0, Math.min(total, ordinal(today) - ordinal(start)));
  const daysLeft = Math.max(0, ordinal(end) - ordinal(today));
  return {
    total,
    elapsed,
    fraction: elapsed / total,
    daysLeft,
    upcoming: today < start,
    overdue: today > end,
  };
}
export function countdownError(
  c: Pick<Countdown, 'title' | 'startDate' | 'endDate' | 'current' | 'target' | 'unit'>,
) {
  if (!c.title.trim() || c.title.length > 100)
    return 'Give this countdown a name, up to 100 characters.';
  if (!validDayKey(c.startDate) || !validDayKey(c.endDate))
    return 'Use real dates in YYYY-MM-DD format.';
  if (c.endDate < c.startDate) return 'The deadline must be on or after the start date.';
  if (ordinal(c.endDate) - ordinal(c.startDate) > 366 * 100)
    return 'Choose a timeline of 100 years or less.';
  if (!Number.isFinite(c.current) || c.current < 0 || !Number.isFinite(c.target) || c.target < 0)
    return 'Progress and target must be nonnegative numbers.';
  if (c.target > 0 && !c.unit.trim()) return 'Add a unit for your progress target.';
  if (c.unit.length > 40) return 'Keep the unit under 40 characters.';
  return '';
}
export function countdownTargets(state: Pick<LifeState, 'trackers' | 'goals'>) {
  return [
    ...tabOptions(state.trackers).map((item) => ({ target: item.target, label: item.label })),
    ...state.goals.map((g) => ({ target: `goal:${g.id}`, label: `Goal · ${g.title}` })),
  ];
}
export function validCountdown(value: unknown): value is Countdown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const c = value as Countdown;
  return (
    typeof c.id === 'string' &&
    c.id.length > 0 &&
    c.id.length < 200 &&
    typeof c.title === 'string' &&
    ['life', 'goal', 'custom'].includes(c.source) &&
    (c.goalId === undefined ||
      (typeof c.goalId === 'string' && c.goalId.length > 0 && c.goalId.length < 200)) &&
    (c.source !== 'goal' || !!c.goalId) &&
    typeof c.current === 'number' &&
    typeof c.target === 'number' &&
    typeof c.unit === 'string' &&
    !countdownError(c) &&
    Array.isArray(c.pins) &&
    c.pins.length <= 200 &&
    c.pins.every(
      (p) =>
        p &&
        typeof p.target === 'string' &&
        (SECTIONS.some((s) => s.target === p.target) ||
          /^(tracker|goal):.{1,199}$/.test(p.target)) &&
        ['top', 'bottom'].includes(p.position) &&
        (p.order === undefined || (Number.isInteger(p.order) && p.order >= 0 && p.order <= 100000)),
    ) &&
    new Set(c.pins.map((p) => p.target)).size === c.pins.length
  );
}
export function resolveCountdown(c: Countdown, state: LifeState): Countdown {
  if (c.source === 'life' && state.profile.lifeHorizon)
    return {
      ...c,
      startDate: state.profile.lifeHorizon.birthDate,
      endDate: horizonDay(state.profile.lifeHorizon),
      target: 0,
      current: 0,
    };
  const goal = c.source === 'goal' && state.goals.find((g) => g.id === c.goalId);
  return goal
    ? {
        ...c,
        startDate: c.startDate > dayKey(goal.deadline) ? dayKey(goal.deadline) : c.startDate,
        endDate: dayKey(goal.deadline),
        current: goal.current,
        target: goal.target,
        unit: goal.unit,
      }
    : c;
}
export function removeGoalWithCountdowns(state: LifeState, id: string): LifeState {
  return {
    ...state,
    goals: state.goals.filter((g) => g.id !== id),
    countdowns: state.countdowns.map((c) =>
      c.source === 'goal' && c.goalId === id
        ? {
            ...resolveCountdown(c, state),
            source: 'custom',
            goalId: undefined,
            pins: c.pins.filter((p) => p.target !== `goal:${id}`),
          }
        : c,
    ),
  };
}
export function pinCountdown(
  state: LifeState,
  id: string,
  target: string,
  position: 'top' | 'bottom' | null,
): LifeState {
  return {
    ...state,
    countdowns: state.countdowns.map((c) =>
      c.id !== id
        ? c
        : {
            ...c,
            pins: [
              ...c.pins.filter((p) => p.target !== target),
              ...(position ? [{ target, position }] : []),
            ],
          },
    ),
  };
}
export function pageCountdowns(state: LifeState, target: string, position?: 'top' | 'bottom') {
  return (state.countdowns || [])
    .filter((c) =>
      c.pins.some((p) => p.target === target && (!position || p.position === position)),
    )
    .sort(
      (a, b) =>
        (a.pins.find((p) => p.target === target)?.order ?? state.countdowns.indexOf(a)) -
        (b.pins.find((p) => p.target === target)?.order ?? state.countdowns.indexOf(b)),
    );
}
export function moveCountdown(
  state: LifeState,
  id: string,
  target: string,
  delta: number,
): LifeState {
  const position = state.countdowns
    .find((c) => c.id === id)
    ?.pins.find((p) => p.target === target)?.position;
  if (!position) return state;
  const selected = pageCountdowns(state, target, position);
  const index = selected.findIndex((c) => c.id === id),
    destination = index + delta;
  if (destination < 0 || destination >= selected.length) return state;
  [selected[index], selected[destination]] = [selected[destination], selected[index]];
  return {
    ...state,
    countdowns: state.countdowns.map((c) => {
      const order = selected.findIndex((item) => item.id === c.id);
      return order < 0
        ? c
        : { ...c, pins: c.pins.map((p) => (p.target === target ? { ...p, order } : p)) };
    }),
  };
}
export function countdownYears(start: string, end: string) {
  const first = calendarDate(start).getFullYear(),
    last = calendarDate(end).getFullYear();
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}
export function countdownYear(year: number, start: string, end: string, today: string) {
  return Array.from({ length: 12 }, (_, month) =>
    monthDays(year, month).filter((d): d is string => !!d),
  )
    .flat()
    .map((date) => ({
      date,
      status:
        date < start || date > end
          ? 'outside'
          : date < today
            ? 'elapsed'
            : date === today
              ? 'today'
              : 'ahead',
    }));
}
// BACKEND: persist countdowns and their ordered page placements by owner/ID.
// Goal progress and life dates are derived from their source, never copied by a timer.
