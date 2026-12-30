export type Space = 'work' | 'fitness' | 'money' | 'health' | 'learning' | 'gaming' | 'personal';
export type EntryKind =
  'activity' | 'expense' | 'income' | 'workout' | 'journal' | 'water' | 'sleep' | 'game' | 'custom';
export interface Entry {
  id: string;
  kind: EntryKind;
  title: string;
  space: Space;
  at: string;
  duration?: number;
  amount?: number;
  notes?: string;
  category?: string;
  mood?: number;
  values?: Record<string, string | number>;
  trackerId?: string;
}
export interface Habit {
  id: string;
  title: string;
  icon: string;
  target: string;
  completions: string[];
  createdAt: string;
}
export interface DailyGoal {
  id: string;
  title: string;
  done: boolean;
}
export interface CalendarHabit {
  id: string;
  title: string;
  target: string;
  done: boolean;
}
export interface CalendarDay {
  date: string;
  includeHabits: boolean;
  goals: DailyGoal[];
  // Snapshot only observed days. Future plans use the live habit list when due.
  habits?: CalendarHabit[];
}
export interface Goal {
  id: string;
  title: string;
  space: Space;
  current: number;
  target: number;
  unit: string;
  deadline: string;
  startDate?: string;
}
export interface Countdown {
  id: string;
  title: string;
  source: 'life' | 'goal' | 'custom';
  goalId?: string;
  startDate: string;
  endDate: string;
  current: number;
  target: number;
  unit: string;
  pins: { target: string; position: 'top' | 'bottom'; order?: number }[];
}
export type ExerciseTracking = 'weighted' | 'bodyweight' | 'timed';
export interface Exercise {
  primaryMuscleId?: string;
  secondaryMuscleIds?: string[];
  id: string;
  name: string;
  muscle: string;
  secondary: string;
  equipment: string;
  cue: string;
  tracking?: ExerciseTracking;
}
export interface WorkoutPlanItem {
  exerciseId: string;
  sets: number;
  reps: number;
  weight: number;
  seconds?: number;
}
export interface WorkoutPlan {
  id: string;
  name: string;
  notes: string;
  exercises: WorkoutPlanItem[];
}
export interface WorkoutSet {
  id: string;
  exerciseId: string;
  weight: number;
  reps: number;
  done: boolean;
  // Snapshot the unit so later exercise edits cannot reinterpret logged sets.
  tracking?: ExerciseTracking;
  seconds?: number;
}
export interface Workout {
  id: string;
  title: string;
  at: string;
  endedAt?: string;
  sets: WorkoutSet[];
}
export interface TrackerField {
  id: string;
  name: string;
  type: 'number' | 'text';
  unit: string;
  required?: boolean;
}
export interface Tracker {
  id: string;
  name: string;
  description: string;
  icon: string;
  fields: TrackerField[];
  category?: 'activity' | 'general';
  templateId?: string;
}
export interface TabPin {
  target: string;
  label?: string;
}
export interface Timer {
  title: string;
  space: Space;
  startedAt: number;
  accumulated: number;
  paused: boolean;
  targetMinutes: number;
}
export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  proposal?: Tracker;
  applied?: boolean;
}
export interface LifeHorizon {
  birthDate: string;
  lifespanYears: number;
  // Validate age when entered, so merely getting older never invalidates storage.
  configuredOn: string;
}
export interface GuiltRival {
  id: string;
  name: string;
  metric: string;
  value: number;
  startDate: string;
  endDate: string;
}
export interface GuiltSettings {
  tone: 'off' | 'dry' | 'brutal';
  showOnToday: boolean;
  metric: string;
  rivals: GuiltRival[];
}
export interface LifeState {
  version: 3;
  navigation: { tabs: TabPin[] };
  demo: boolean;
  profile: {
    name: string;
    currency: 'INR' | 'USD' | 'EUR' | 'GBP';
    monthlyBudget: number;
    focusGoal: number;
    lifeHorizon?: LifeHorizon;
  };
  entries: Entry[];
  habits: Habit[];
  goals: Goal[];
  calendarDays: CalendarDay[];
  countdowns: Countdown[];
  guilt: GuiltSettings;
  workouts: Workout[];
  customExercises: Exercise[];
  workoutPlans: WorkoutPlan[];
  trackers: Tracker[];
  timer: Timer | null;
  activeWorkoutId: string | null;
  messages: ChatMessage[];
  widgets: string[];
}
