import type { LifeState } from './types';
import { defaultTabs } from './navigation';
import { defaultGuilt } from './guilt';

// A new installation is always empty. Templates are offered only when requested.
export function createState(): LifeState {
  return {
    version: 3,
    demo: false,
    navigation: { tabs: defaultTabs() },
    profile: { name: '', currency: 'INR', monthlyBudget: 0, focusGoal: 2 },
    entries: [],
    habits: [],
    goals: [],
    calendarDays: [],
    countdowns: [],
    guilt: defaultGuilt(),
    workouts: [],
    customExercises: [],
    workoutPlans: [],
    trackers: [],
    messages: [],
    timer: null,
    activeWorkoutId: null,
    widgets: ['overview', 'timeline', 'habits', 'spaces'],
  };
}
