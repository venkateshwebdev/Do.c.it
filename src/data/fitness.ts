import { muscleNames } from './muscles';
import { EXERCISES } from './catalog';
import type {
  Exercise,
  ExerciseTracking,
  LifeState,
  Workout,
  WorkoutPlan,
  WorkoutPlanItem,
  WorkoutSet,
} from './types';
import { uid } from '../lib/format';

export const MUSCLES = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Adductors',
  'Hip flexors',
  'Shins',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Core',
  'Calves',
  'Full body',
];
export const TRACKING_LABELS: Record<ExerciseTracking, string> = {
  weighted: 'Weight + reps',
  bodyweight: 'Bodyweight',
  timed: 'Time / hold',
};
export const exerciseMode = (exercise: Exercise): ExerciseTracking =>
  exercise.tracking || 'weighted';
// Older sets always represented kg × reps, including legacy IDs named pullup/plank.
export const setMode = (set: WorkoutSet): ExerciseTracking => set.tracking || 'weighted';
export const exerciseLibrary = (state: LifeState): Exercise[] => [
  ...EXERCISES,
  ...(state.customExercises || []),
];
export const searchExercises = (exercises: Exercise[], query: string) => {
  const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const term = normalize(query);
  return exercises.filter((e) =>
    normalize(`${e.name} ${e.muscle} ${e.secondary} ${muscleNames(e)} ${e.equipment}`).includes(
      term,
    ),
  );
};
export const planItem = (exercise: Exercise): WorkoutPlanItem => ({
  exerciseId: exercise.id,
  sets: 3,
  weight: 0,
  reps: exerciseMode(exercise) === 'timed' ? 0 : 10,
  ...(exerciseMode(exercise) === 'timed' ? { seconds: 30 } : {}),
});
export const PRESET_PLANS: WorkoutPlan[] = Object.entries({
  'Push day': ['bench', 'incline', 'ohp', 'triceps'],
  'Pull day': ['pullup', 'row', 'biceps'],
  'Leg day': ['squat', 'rdl', 'legpress', 'calf'],
  'Full body': ['squat', 'bench', 'row', 'plank'],
  Bodyweight: ['push-up', 'pull-up', 'bodyweight-squat', 'plank-hold'],
}).map(([name, ids]) => ({
  id: `preset:${name}`,
  name,
  notes: '',
  exercises: ids.map((id) => planItem(EXERCISES.find((e) => e.id === id)!)),
}));
export function createSets(
  exercise: Exercise,
  item = planItem(exercise),
  previous?: WorkoutSet,
): WorkoutSet[] {
  const tracking = exerciseMode(exercise);
  const compatible = previous && setMode(previous) === tracking ? previous : undefined;
  return Array.from({ length: item.sets }, () => ({
    id: uid(),
    exerciseId: exercise.id,
    tracking,
    done: false,
    weight: tracking === 'timed' ? 0 : (compatible?.weight ?? item.weight),
    reps: tracking === 'timed' ? 0 : (compatible?.reps ?? item.reps),
    ...(tracking === 'timed' ? { seconds: compatible?.seconds ?? item.seconds ?? 30 } : {}),
  }));
}
export function startWorkoutState(
  state: LifeState,
  title: string,
  items: WorkoutPlanItem[],
  at = new Date().toISOString(),
): LifeState {
  if (state.activeWorkoutId) return state;
  const library = exerciseLibrary(state);
  if (!title.trim() || items.some((item) => !library.some((e) => e.id === item.exerciseId)))
    return state;
  const workout: Workout = {
    id: uid(),
    title: title.trim(),
    at,
    sets: items.flatMap((item) =>
      createSets(
        library.find((e) => e.id === item.exerciseId)!,
        item,
      ),
    ),
  };
  return { ...state, activeWorkoutId: workout.id, workouts: [workout, ...state.workouts] };
}
export function canCompleteSet(set: WorkoutSet) {
  return setMode(set) === 'timed'
    ? Number.isFinite(set.seconds) && (set.seconds || 0) > 0
    : Number.isFinite(set.weight) && set.weight >= 0 && Number.isInteger(set.reps) && set.reps > 0;
}
// Volume counts only external weight, never invented bodyweight or timed holds.
export const workoutVolume = (workout: Workout) =>
  workout.sets
    .filter((s) => s.done && setMode(s) !== 'timed')
    .reduce((total, s) => total + s.weight * s.reps, 0);
export const setValue = (set: WorkoutSet) =>
  setMode(set) === 'timed'
    ? set.seconds || 0
    : setMode(set) === 'bodyweight'
      ? set.reps
      : set.weight;
export const progressUnit = (exercise: Exercise) =>
  exerciseMode(exercise) === 'timed'
    ? 'sec'
    : exerciseMode(exercise) === 'bodyweight'
      ? 'reps'
      : 'kg';
export function setDescription(set: WorkoutSet) {
  if (setMode(set) === 'timed') return `${set.seconds || 0} sec`;
  if (setMode(set) === 'bodyweight')
    return `${set.reps} reps${set.weight ? ` · +${set.weight} kg` : ' · bodyweight'}`;
  return `${set.weight} kg × ${set.reps}`;
}
export function workoutSummary(workout: Workout) {
  const completed = workout.sets.filter((s) => s.done);
  const reps = completed.filter((s) => setMode(s) !== 'timed').reduce((n, s) => n + s.reps, 0);
  const seconds = completed
    .filter((s) => setMode(s) === 'timed')
    .reduce((n, s) => n + (s.seconds || 0), 0);
  const volume = workoutVolume(workout);
  return [
    `${completed.length} sets`,
    reps ? `${reps} reps` : '',
    seconds ? `${seconds} sec holds` : '',
    volume ? `${volume.toLocaleString()} kg volume` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
export function planFromWorkout(workout: Workout, name = workout.title): WorkoutPlan {
  return {
    id: uid(),
    name,
    notes: '',
    exercises: [...new Set(workout.sets.map((s) => s.exerciseId))].map((exerciseId) => {
      const sets = workout.sets.filter((s) => s.exerciseId === exerciseId);
      const first = sets[0];
      return {
        exerciseId,
        sets: sets.length,
        weight: first.weight,
        reps: first.reps,
        ...(first.seconds !== undefined ? { seconds: first.seconds } : {}),
      };
    }),
  };
}
// BACKEND: sync customExercises and workoutPlans as owned entities with stable IDs.
// Workout sets are independent snapshots; editing/deleting a split never changes history.
