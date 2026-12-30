import { muscleTarget } from './muscles';
import type { LifeState } from './types';
import { defaultActivities } from './activities';
import { defaultTabs, validTabs } from './navigation';
import { EXERCISES } from './catalog';
import { validDayKey } from './calendar';
import { validLifeHorizon } from './days-left';
import { validCountdown } from './countdowns';
import { defaultGuilt, validGuilt } from './guilt';
type Obj = Record<string, unknown>;
const obj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length < 100000;
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const date = (v: unknown) => text(v) && !Number.isNaN(new Date(v).getTime());
const id = (v: unknown) => text(v) && v.length > 0 && v.length < 200;
const optional = (v: unknown, check: (v: unknown) => boolean) => v === undefined || check(v);
const space = (v: unknown) =>
  ['work', 'fitness', 'money', 'health', 'learning', 'gaming', 'personal'].includes(String(v));
const list = (v: unknown, check: (v: unknown) => boolean): v is Obj[] =>
  Array.isArray(v) && v.length <= 100000 && v.every(check);
const entities = (v: unknown, check: (v: unknown) => boolean): v is Obj[] =>
  list(v, (item) => obj(item) && id(item.id) && check(item)) &&
  new Set(v.map((item) => item.id)).size === v.length;
const fields = (v: unknown) =>
  entities(
    v,
    (f) =>
      obj(f) &&
      text(f.name) &&
      ['number', 'text'].includes(String(f.type)) &&
      text(f.unit) &&
      optional(f.required, (r) => typeof r === 'boolean'),
  ) &&
  v.length > 0 &&
  v.length <= 20;
const tracker = (v: unknown) =>
  obj(v) &&
  id(v.id) &&
  text(v.name) &&
  text(v.description) &&
  text(v.icon) &&
  fields(v.fields) &&
  optional(v.category, (c) => c === 'activity' || c === 'general') &&
  optional(v.templateId, id);
const tracking = (v: unknown) => ['weighted', 'bodyweight', 'timed'].includes(String(v));
const name = (v: unknown) => text(v) && v.trim().length > 0 && v.length <= 100;
const customExercise = (v: unknown) =>
  obj(v) &&
  name(v.name) &&
  name(v.muscle) &&
  text(v.secondary) &&
  text(v.equipment) &&
  text(v.cue) &&
  optional(v.tracking, tracking) &&
  optional(v.primaryMuscleId, (id) => typeof id === 'string' && !!muscleTarget(id)) &&
  optional(
    v.secondaryMuscleIds,
    (ids) =>
      Array.isArray(ids) &&
      ids.length <= 32 &&
      new Set(ids).size === ids.length &&
      ids.every((id) => typeof id === 'string' && !!muscleTarget(id)),
  ) &&
  !EXERCISES.some((e) => e.id === v.id);
function validateRecords(v: unknown): v is LifeState {
  if (
    !obj(v) ||
    ![1, 2, 3].includes(Number(v.version)) ||
    typeof v.demo !== 'boolean' ||
    !obj(v.profile)
  )
    return false;
  const p = v.profile;
  if (
    !text(p.name) ||
    !['INR', 'USD', 'EUR', 'GBP'].includes(String(p.currency)) ||
    !number(p.monthlyBudget) ||
    !number(p.focusGoal) ||
    p.focusGoal <= 0 ||
    p.focusGoal > 24 ||
    !optional(p.lifeHorizon, validLifeHorizon)
  )
    return false;
  if (
    !entities(
      v.entries,
      (e) =>
        obj(e) &&
        [
          'activity',
          'expense',
          'income',
          'workout',
          'journal',
          'water',
          'sleep',
          'game',
          'custom',
        ].includes(String(e.kind)) &&
        text(e.title) &&
        space(e.space) &&
        date(e.at) &&
        optional(e.duration, number) &&
        optional(e.amount, number) &&
        optional(e.notes, text) &&
        optional(e.category, text) &&
        optional(e.mood, (m) => number(m) && Number.isInteger(m) && m >= 1 && m <= 5) &&
        optional(e.trackerId, id) &&
        optional(
          e.values,
          (vals) => obj(vals) && Object.values(vals).every((x) => text(x) || number(x)),
        ),
    )
  )
    return false;
  if (
    !entities(
      v.habits,
      (h) =>
        obj(h) &&
        text(h.title) &&
        text(h.icon) &&
        text(h.target) &&
        date(h.createdAt) &&
        list(h.completions, (d) => text(d) && /^\d{4}-\d{2}-\d{2}$/.test(d) && date(d)),
    )
  )
    return false;
  if (
    !entities(
      v.goals,
      (g) =>
        obj(g) &&
        text(g.title) &&
        space(g.space) &&
        number(g.current) &&
        number(g.target) &&
        g.target > 0 &&
        text(g.unit) &&
        date(g.deadline) &&
        optional(g.startDate, validDayKey),
    )
  )
    return false;
  if (!optional(v.guilt, validGuilt)) return false;
  if (!optional(v.customExercises, (items) => entities(items, customExercise))) return false;
  if (!optional(v.countdowns, (items) => entities(items, validCountdown))) return false;
  if (
    !optional(
      v.calendarDays,
      (days) =>
        list(
          days,
          (d) =>
            obj(d) &&
            validDayKey(d.date) &&
            typeof d.includeHabits === 'boolean' &&
            entities(
              d.goals,
              (g) =>
                obj(g) &&
                text(g.title) &&
                g.title.trim().length > 0 &&
                g.title.length <= 120 &&
                typeof g.done === 'boolean',
            ) &&
            d.goals.length <= 100 &&
            optional(d.habits, (habits) =>
              entities(
                habits,
                (h) => obj(h) && text(h.title) && text(h.target) && typeof h.done === 'boolean',
              ),
            ),
        ) && new Set(days.map((d) => d.date)).size === days.length,
    )
  )
    return false;
  const exerciseIds = new Set([
    ...EXERCISES.map((e) => e.id),
    ...(Array.isArray(v.customExercises) ? v.customExercises.map((e: Obj) => e.id) : []),
  ]);
  if (
    !optional(v.workoutPlans, (plans) =>
      entities(
        plans,
        (p) =>
          obj(p) &&
          name(p.name) &&
          text(p.notes) &&
          Array.isArray(p.exercises) &&
          p.exercises.length > 0 &&
          p.exercises.length <= 100 &&
          new Set(p.exercises.map((e: Obj) => e?.exerciseId)).size === p.exercises.length &&
          p.exercises.every(
            (e: unknown) =>
              obj(e) &&
              exerciseIds.has(e.exerciseId) &&
              number(e.sets) &&
              Number.isInteger(e.sets) &&
              e.sets >= 1 &&
              e.sets <= 50 &&
              number(e.weight) &&
              number(e.reps) &&
              Number.isInteger(e.reps) &&
              optional(e.seconds, number),
          ),
      ),
    )
  )
    return false;
  if (
    !entities(
      v.workouts,
      (w) =>
        obj(w) &&
        text(w.title) &&
        date(w.at) &&
        optional(w.endedAt, date) &&
        entities(
          w.sets,
          (s) =>
            obj(s) &&
            exerciseIds.has(s.exerciseId) &&
            number(s.weight) &&
            number(s.reps) &&
            Number.isInteger(s.reps) &&
            optional(s.tracking, tracking) &&
            optional(s.seconds, number) &&
            (s.tracking !== 'timed' || number(s.seconds)) &&
            typeof s.done === 'boolean',
        ),
    )
  )
    return false;
  if (!entities(v.trackers, tracker)) return false;
  if (
    !entities(
      v.messages,
      (m) =>
        obj(m) &&
        ['user', 'assistant'].includes(String(m.role)) &&
        text(m.text) &&
        optional(m.proposal, tracker) &&
        optional(m.applied, (a) => typeof a === 'boolean'),
    )
  )
    return false;
  if (
    !Array.isArray(v.widgets) ||
    !v.widgets.every((w) => ['overview', 'timeline', 'habits', 'spaces'].includes(w))
  )
    return false;
  if (
    v.activeWorkoutId !== null &&
    (!id(v.activeWorkoutId) || !v.workouts.some((w) => w.id === v.activeWorkoutId && !w.endedAt))
  )
    return false;
  if (v.timer !== null) {
    const t = v.timer;
    if (
      !obj(t) ||
      !text(t.title) ||
      !space(t.space) ||
      !number(t.startedAt) ||
      !number(t.accumulated) ||
      typeof t.paused !== 'boolean' ||
      !number(t.targetMinutes) ||
      t.targetMinutes < 1 ||
      t.targetMinutes > 1440
    )
      return false;
  }
  return true;
}
export function validateState(v: unknown): v is LifeState {
  return (
    validateRecords(v) &&
    v.version === 3 &&
    Array.isArray(v.customExercises) &&
    Array.isArray(v.workoutPlans) &&
    Array.isArray(v.calendarDays) &&
    Array.isArray(v.countdowns) &&
    validGuilt(v.guilt) &&
    obj(v.navigation) &&
    validTabs(v.navigation.tabs, v.trackers)
  );
}
export function parseBackup(raw: string): LifeState {
  if (raw.length > 10 * 1024 * 1024)
    throw new Error('This backup is larger than the 10 MB import limit.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('This file is not valid JSON. Choose a Doc.it backup.');
  }
  // BACKEND: run the same versioned migration when importing server snapshots.
  // Validate every legacy record before migrating; preserve IDs, values and history.
  if (obj(parsed) && parsed.version === 1 && validateRecords(parsed)) {
    parsed = {
      ...parsed,
      version: 2,
      trackers: defaultActivities(parsed.trackers),
      navigation: { tabs: defaultTabs() },
    };
  }
  if (
    obj(parsed) &&
    parsed.version === 2 &&
    validateRecords(parsed) &&
    obj(parsed.navigation) &&
    validTabs(parsed.navigation.tabs, parsed.trackers)
  ) {
    parsed = { ...parsed, version: 3 };
  }
  // Add new local feature defaults to older v3 snapshots; retain every existing record.
  if (obj(parsed) && parsed.version === 3) {
    parsed = {
      customExercises: [],
      workoutPlans: [],
      calendarDays: [],
      countdowns: [],
      guilt: defaultGuilt(),
      ...parsed,
    };
  }
  if (!validateState(parsed))
    throw new Error(
      'This backup has an unsupported version or invalid records. Nothing has been changed.',
    );
  return parsed;
}
