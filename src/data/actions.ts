import { toggleDayHabit } from './calendar';
import type { Entry, LifeState, Space } from './types';
import { dayKey, timerSeconds, uid } from '../lib/format';
export function toggleHabitState(state: LifeState, id: string, date = dayKey()): LifeState {
  return toggleDayHabit(state, id, date);
}
export function startTimerState(
  state: LifeState,
  title: string,
  space: Space,
  targetMinutes: number,
  now = Date.now(),
): LifeState {
  if (state.timer) return state;
  return {
    ...state,
    timer: { title, space, startedAt: now, accumulated: 0, paused: false, targetMinutes },
  };
}
export function pauseTimerState(state: LifeState, now = Date.now()): LifeState {
  if (!state.timer) return state;
  return {
    ...state,
    timer: {
      ...state.timer,
      accumulated: timerSeconds(state.timer, now),
      startedAt: now,
      paused: !state.timer.paused,
    },
  };
}
export function finishTimerState(state: LifeState, now = Date.now()): LifeState {
  if (!state.timer) return state;
  const entry: Entry = {
    id: uid(),
    kind: state.timer.space === 'gaming' ? 'game' : 'activity',
    title: state.timer.title,
    space: state.timer.space,
    at: new Date(now).toISOString(),
    duration: Math.round(timerSeconds(state.timer, now)),
  };
  return { ...state, timer: null, entries: [entry, ...state.entries] };
}
