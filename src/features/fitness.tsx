import { SectionRecapLink } from '@/components/life/section-recap-link';
import { useDeviceServices } from '@/components/life/device-services';
import { SectionTabs } from '@/components/life/section-tabs';
import { RADIUS } from '@/components/life/radius';
import { useRouteCommand } from '@/components/life/route-command';
import React, { useCallback, useState } from 'react';
import { View, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import type { Exercise, Workout, WorkoutPlan, WorkoutPlanItem, WorkoutSet } from '@/data/types';
import { useLife, useNow } from '@/data/store';
import {
  exerciseLibrary,
  exerciseMode,
  MUSCLES,
  PRESET_PLANS,
  createSets,
  canCompleteSet,
  startWorkoutState,
  workoutVolume,
  workoutSummary,
  setDescription,
  setMode,
  setValue,
  progressUnit,
  planFromWorkout,
  searchExercises,
} from '@/data/fitness';
import {
  ExerciseForm,
  ExercisePicker,
  PlanEditor,
  WorkoutSetup,
  NumberField,
} from '@/components/life/gym-builder';
import { duration, uid } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  Chip,
  ConfirmButton,
  Empty,
  Field,
  IconButton,
  PageTitle,
  SectionTitle,
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { Bars } from '@/components/life/charts';
import { MuscleExplorer } from '@/components/life/muscle-explorer';
import { muscleLabel, muscleNames, targetsMuscle } from '@/data/muscles';
export default function Fitness() {
  const { C, S } = useTheme();
  const { state, update, notify } = useLife();
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 320;
  const compactSets = width / fontScale < 360;
  const wideAtlas = width / fontScale >= 760;
  const [targetMuscleId, setTargetMuscleId] = useState('pec-major');
  const [libraryTarget, setLibraryTarget] = useState<string>();
  const [newMuscleId, setNewMuscleId] = useState<string>();
  const [tab, setTab] = useState('Overview');
  const [muscle, setMuscle] = useState('Chest');
  const [exerciseId, setExerciseId] = useState('bench');
  const [picker, setPicker] = useState(false);
  const [start, setStart] = useState(false);
  const [planId, setPlanId] = useState<string>();
  const [planEditor, setPlanEditor] = useState<WorkoutPlan | 'new' | null>(null);
  const [exerciseEditor, setExerciseEditor] = useState<Exercise | 'new' | null>(null);
  const [returnToStart, setReturnToStart] = useState(false);
  const { rest, setRest } = useDeviceServices();
  const restUntil = rest?.workoutId === state.activeWorkoutId ? rest?.until || 0 : 0;
  const setRestUntil = (until: number) =>
    setRest(until && state.activeWorkoutId ? { until, workoutId: state.activeWorkoutId } : null);
  const [detail, setDetail] = useState<Workout | null>(null);
  const [query, setQuery] = useState('');
  const exercises = exerciseLibrary(state);
  const plans = [...(state.workoutPlans || []), ...PRESET_PLANS];
  const active = state.workouts.find((w) => w.id === state.activeWorkoutId);
  const now = useNow(!!active);
  const hasActiveWorkout = !!active;
  const openWorkout = useCallback(() => {
    if (hasActiveWorkout) setTab('Workout');
    else setStart(true);
  }, [hasActiveWorkout]);
  useRouteCommand({
    workout: openWorkout,
    exercise: () => {
      setTab('Exercise library');
      setNewMuscleId(undefined);
      setExerciseEditor('new');
    },
    split: () => {
      setTab('Splits');
      setPlanEditor('new');
    },
    library: () => {
      setTab('Exercise library');
      setMuscle('All muscles');
      setLibraryTarget(undefined);
      setQuery('');
    },
    splits: () => setTab('Splits'),
    history: () => setTab('History'),
  });
  const history = state.workouts.filter((w) => w.endedAt).sort((a, b) => b.at.localeCompare(a.at));
  const selectedExercise = exercises.find((e) => e.id === exerciseId) || exercises[0];
  const exerciseHistory = history
    .filter((w) =>
      w.sets.some(
        (s) =>
          s.exerciseId === exerciseId && s.done && setMode(s) === exerciseMode(selectedExercise),
      ),
    )
    .slice(0, 6)
    .reverse();
  const best = Math.max(
    0,
    ...history.flatMap((w) =>
      w.sets
        .filter(
          (s) =>
            s.done && s.exerciseId === exerciseId && setMode(s) === exerciseMode(selectedExercise),
        )
        .map(setValue),
    ),
  );
  const volume = workoutVolume;
  const totalVolume = history.reduce((n, w) => n + volume(w), 0);
  const previous = (id: string) =>
    history.flatMap((w) => w.sets).find((s) => s.exerciseId === id && s.done);
  const makeSets = (id: string, count = 3): WorkoutSet[] => {
    const exercise = exercises.find((e) => e.id === id)!;
    const sets = createSets(exercise, undefined, previous(id));
    return sets.slice(0, count);
  };
  const startWorkout = (title: string, items: WorkoutPlanItem[]) => {
    if (active) return setStart(false);
    update((s) => startWorkoutState(s, title, items));
    setStart(false);
    setTab('Workout');
    if (!items.length) setPicker(true);
    notify('Your workout has started');
  };
  const addExercise = (exercise: Exercise) => {
    update((s) => ({
      ...s,
      workouts: s.workouts.map((w) =>
        w.id === s.activeWorkoutId
          ? { ...w, sets: [...w.sets, ...createSets(exercise, undefined, previous(exercise.id))] }
          : w,
      ),
    }));
    setPicker(false);
    notify('Exercise added to your workout');
  };
  const changeSet = (id: string, patch: Partial<WorkoutSet>) =>
    update((s) => ({
      ...s,
      workouts: s.workouts.map((w) =>
        w.id === active?.id
          ? { ...w, sets: w.sets.map((set) => (set.id === id ? { ...set, ...patch } : set)) }
          : w,
      ),
    }));
  const finish = () => {
    if (!active) return;
    if (!active.sets.some((s) => s.done))
      return notify('Complete at least one set before saving your workout.');
    const endedAt = new Date().toISOString();
    const durationSec = Math.max(1, Math.round((now - new Date(active.at).getTime()) / 1000));
    update((s) => ({
      ...s,
      activeWorkoutId: null,
      workouts: s.workouts.map((w) => (w.id === active.id ? { ...w, endedAt } : w)),
      entries: [
        {
          id: uid(),
          kind: 'workout',
          title: active.title,
          at: active.at,
          duration: durationSec,
          space: 'fitness',
          notes: workoutSummary(active),
          values: { workoutId: active.id, volume: volume(active) },
        },
        ...s.entries,
      ],
    }));
    setRestUntil(0);
    setTab('History');
    notify('Another workout in the books. Well done.');
  };
  const library = searchExercises(exercises, query).filter((e) =>
    libraryTarget
      ? targetsMuscle(e, libraryTarget)
      : muscle === 'All muscles' || e.muscle === muscle,
  );
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="FITNESS & MOVEMENT"
        title="Gym"
        subtitle="Your training, set by set."
        headerAction={{
          icon: 'play',
          label: active ? 'Resume workout' : 'Start workout',
          onPress: openWorkout,
        }}
      />
      <SectionRecapLink section="gym" label="Make a Gym card" />
      <SectionTabs
        options={[
          'Overview',
          { value: 'Workout', label: active ? 'Live' : 'Workout' },
          'Splits',
          { value: 'Exercise library', label: 'Exercises' },
          'History',
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'Overview' && (
        <>
          {!!history.length && (
            <View style={{ flexDirection: compact ? 'column' : 'row', gap: 8 }}>
              {[
                {
                  label: 'Workouts',
                  value: String(history.length),
                  unit: 'sessions',
                },
                {
                  label: 'Volume',
                  value: `${(totalVolume / 1000).toFixed(1)}k`,
                  unit: 'external kilograms',
                },
                {
                  label: 'Time',
                  value: duration(
                    history.reduce(
                      (n, w) =>
                        n + (new Date(w.endedAt!).getTime() - new Date(w.at).getTime()) / 1000,
                      0,
                    ),
                  ),
                  unit: 'training',
                },
              ].map((s) => (
                <Card
                  key={s.label}
                  style={{
                    flex: compact ? undefined : 1,
                    minWidth: 0,
                    padding: compact ? 18 : 12,
                  }}
                >
                  <T size={10} color={C.muted}>
                    {s.label}
                  </T>
                  <T size={25} weight="600" color={C.ink} style={{ marginVertical: 10 }}>
                    {s.value}
                  </T>
                  <T size={11} color={C.muted}>
                    {s.unit}
                  </T>
                </Card>
              ))}
            </View>
          )}
          <View
            style={{
              flexDirection: wideAtlas ? 'row' : 'column',
              alignItems: wideAtlas ? 'flex-start' : 'stretch',
              gap: 20,
            }}
          >
            <Card style={{ flex: wideAtlas ? 1 : undefined }}>
              <MuscleExplorer
                selected={targetMuscleId}
                exercises={exercises}
                onSelect={(id) => {
                  setTargetMuscleId(id);
                  const related = exercises.find((e) => targetsMuscle(e, id));
                  if (related) setExerciseId(related.id);
                }}
                onExplore={(id) => {
                  setLibraryTarget(id);
                  setQuery('');
                  setTab('Exercise library');
                }}
                onCreate={(id) => {
                  setNewMuscleId(id);
                  setExerciseEditor('new');
                }}
              />
            </Card>
            <Card style={{ flex: wideAtlas ? 1 : undefined }}>
              <SectionTitle
                title="Progress you can feel"
                subtitle={`Your best completed set in ${progressUnit(selectedExercise)}, session by session.`}
              />
              <View style={[S.between, { marginBottom: 15, gap: 12 }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T size={16} weight="600" lines={2}>
                    {selectedExercise.name}
                  </T>
                  <T size={11} color={C.muted}>
                    {selectedExercise.muscle} · {selectedExercise.equipment}
                  </T>
                </View>
                {exerciseHistory.length > 0 && (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Badge red>PERSONAL BEST</Badge>
                    <T size={27} weight="600">
                      {best}
                      <T size={13} color={C.muted}>
                        {' '}
                        {progressUnit(selectedExercise)}
                      </T>
                    </T>
                  </View>
                )}
              </View>
              {exerciseHistory.length ? (
                <Bars
                  values={exerciseHistory.map((w) =>
                    Math.max(
                      ...w.sets
                        .filter(
                          (s) =>
                            s.exerciseId === exerciseId &&
                            s.done &&
                            setMode(s) === exerciseMode(selectedExercise),
                        )
                        .map(setValue),
                    ),
                  )}
                  labels={exerciseHistory.map((w) =>
                    new Date(w.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  )}
                  height={177}
                  unit={` ${progressUnit(selectedExercise)}`}
                  active={exerciseHistory.length - 1}
                />
              ) : (
                <Empty
                  icon="chart"
                  title="Your progress starts here."
                  description="Complete a set of this exercise to start your history."
                />
              )}
              <View
                style={{
                  marginTop: 24,
                  padding: 15,
                  backgroundColor: C.bg,
                  borderRadius: RADIUS.control,
                }}
              >
                <T size={11} color={C.muted}>
                  Build at your pace. Compare your progress with your past self.
                </T>
              </View>
            </Card>
          </View>
        </>
      )}
      {tab === 'Splits' && (
        <View style={{ gap: 14 }}>
          <SectionTitle
            title="Your splits"
            subtitle="Build a routine or customize a starting point."
            action={
              <IconButton
                name="plus"
                label="Create split"
                onPress={() => {
                  setReturnToStart(false);
                  setPlanEditor('new');
                }}
              />
            }
          />
          {plans.map((plan) => (
            <Card key={plan.id} style={{ gap: 12 }}>
              <View style={[S.between, { gap: 12 }]}>
                <View style={{ flex: 1 }}>
                  <T size={17} weight="600">
                    {plan.name}
                  </T>
                  <T size={11} color={C.muted}>
                    {plan.exercises.length} exercises ·{' '}
                    {plan.exercises.reduce((n, e) => n + e.sets, 0)} sets
                  </T>
                </View>
                <Badge>{plan.id.startsWith('preset:') ? 'Preset' : 'Yours'}</Badge>
              </View>
              {!!plan.notes && (
                <T size={12} color={C.muted}>
                  {plan.notes}
                </T>
              )}
              <T size={12} color={C.muted} lines={2}>
                {plan.exercises
                  .map((item) => exercises.find((e) => e.id === item.exerciseId)?.name)
                  .join(' · ')}
              </T>
              <View style={[S.row, { gap: 8, flexWrap: 'wrap' }]}>
                <Button
                  small
                  variant="secondary"
                  icon="edit"
                  label={`Edit ${plan.name}`}
                  onPress={() => {
                    setReturnToStart(false);
                    setPlanEditor(plan);
                  }}
                >
                  {plan.id.startsWith('preset:') ? 'Customize' : 'Edit'}
                </Button>
                <Button
                  small
                  variant="ghost"
                  icon="play"
                  label={`Start ${plan.name}`}
                  onPress={() => {
                    setPlanId(plan.id);
                    if (active) setTab('Workout');
                    else setStart(true);
                  }}
                >
                  Start
                </Button>
              </View>
            </Card>
          ))}
        </View>
      )}
      {tab === 'Exercise library' && (
        <Card>
          <SectionTitle
            title="A movement for every muscle"
            subtitle={`${exercises.length} exercises. Add your own movements and variations.`}
            action={
              <IconButton
                name="plus"
                label="Create custom exercise"
                onPress={() => {
                  setNewMuscleId(libraryTarget);
                  setExerciseEditor('new');
                }}
              />
            }
          />
          <Field placeholder="Find an exercise…" value={query} onChangeText={setQuery} />
          {libraryTarget ? (
            <View style={[S.between, { marginVertical: 14 }]}>
              <T size={13} color={C.red} weight="600" style={{ flex: 1 }}>
                {muscleLabel(libraryTarget)} · {library.length}
              </T>
              <Button
                small
                variant="ghost"
                icon="close"
                label="Clear muscle filter"
                onPress={() => {
                  setLibraryTarget(undefined);
                  setMuscle('All muscles');
                }}
              >
                Clear
              </Button>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 7, paddingVertical: 14 }}
            >
              {['All muscles', ...new Set([...MUSCLES, ...exercises.map((e) => e.muscle)])].map(
                (m) => (
                  <Chip key={m} label={m} selected={muscle === m} onPress={() => setMuscle(m)} />
                ),
              )}
            </ScrollView>
          )}
          {!library.length && (
            <Empty
              title="No matching movements"
              description="Try another search, or create your own exercise for this muscle."
            />
          )}
          {library.map((e) => (
            <View
              key={e.id}
              style={{ paddingVertical: 20, borderTopWidth: 1, borderColor: C.line, gap: 10 }}
            >
              <View style={S.between}>
                <View style={{ flex: 1 }}>
                  <T size={16} weight="600">
                    {e.name}
                  </T>
                  <T size={11} color={C.muted}>
                    {muscleNames(e) || `${e.muscle} · ${e.secondary}`}
                  </T>
                </View>
                <Badge>{e.equipment}</Badge>
              </View>
              <T size={12} color={C.muted}>
                {e.cue}
              </T>
              <View style={[S.row, { gap: 10, flexWrap: 'wrap' }]}>
                <Button
                  small
                  variant="secondary"
                  icon="chart"
                  onPress={() => {
                    setExerciseId(e.id);
                    setTab('Overview');
                  }}
                >
                  View progress
                </Button>
                {state.customExercises?.some((custom) => custom.id === e.id) && (
                  <Button
                    small
                    variant="ghost"
                    icon="edit"
                    label={`Edit ${e.name}`}
                    onPress={() => setExerciseEditor(e)}
                  >
                    Edit
                  </Button>
                )}
                {active && (
                  <Button
                    small
                    icon="plus"
                    onPress={() => {
                      update((s) => ({
                        ...s,
                        workouts: s.workouts.map((w) =>
                          w.id === active.id ? { ...w, sets: [...w.sets, ...makeSets(e.id)] } : w,
                        ),
                      }));
                      notify('Exercise added to your workout');
                    }}
                  >
                    Add to workout
                  </Button>
                )}
              </View>
            </View>
          ))}
          {!library.length && (
            <Empty title="No movements found." description="Try another muscle group or search." />
          )}
        </Card>
      )}
      {tab === 'Workout' &&
        (active ? (
          <View style={S.stack}>
            <Card style={{ backgroundColor: C.black, borderColor: C.black }}>
              <View style={[S.between, { flexWrap: 'wrap' }]}>
                <View style={{ flexGrow: 1, flexBasis: 220, minWidth: 0 }}>
                  <Badge dark>IN PROGRESS</Badge>
                  <T size={26} color={C.white} weight="600" style={{ marginTop: 10 }}>
                    {active.title}
                  </T>
                  <T size={12} color="#9999A2">
                    {duration((now - new Date(active.at).getTime()) / 1000)} elapsed ·{' '}
                    {workoutSummary(active)}
                  </T>
                </View>
                <Button icon="check" onPress={finish}>
                  Finish workout
                </Button>
              </View>
            </Card>
            {restUntil > now && (
              <View
                style={[
                  S.between,
                  { backgroundColor: C.redSoft, borderRadius: RADIUS.card, padding: 16 },
                ]}
              >
                <T weight="600" color={C.red}>
                  Rest · {Math.ceil((restUntil - now) / 1000)}s
                </T>
                <View style={S.row}>
                  <Button small variant="ghost" onPress={() => setRestUntil(restUntil + 30000)}>
                    +30s
                  </Button>
                  <Button small variant="ghost" onPress={() => setRestUntil(0)}>
                    Skip
                  </Button>
                </View>
              </View>
            )}
            {[...new Set(active.sets.map((s) => s.exerciseId))].map((id) => {
              const e = exercises.find((e) => e.id === id)!;
              const sets = active.sets.filter((s) => s.exerciseId === id);
              const prev = previous(id);
              const mode = setMode(sets[0]);
              return (
                <Card key={id}>
                  <SectionTitle
                    title={e.name}
                    subtitle={`${e.muscle}${e.secondary ? ` · ${e.secondary}` : ''}`}
                    action={<Badge>{e.equipment}</Badge>}
                  />
                  <View
                    style={{
                      backgroundColor: C.bg,
                      padding: 12,
                      borderRadius: RADIUS.control,
                      marginBottom: 18,
                    }}
                  >
                    <T size={11} color={C.muted}>
                      {mode === 'bodyweight'
                        ? 'Leave added kg at 0 for bodyweight. Add external weight only if used.'
                        : mode === 'timed'
                          ? 'Log the duration of each hold in seconds.'
                          : e.cue || 'Record the weight and reps for each set.'}
                    </T>
                  </View>
                  {mode !== 'weighted' && !!e.cue && (
                    <T size={12} color={C.muted} style={{ marginBottom: 12 }}>
                      {e.cue}
                    </T>
                  )}
                  <View style={[S.row, { gap: 10, marginBottom: 10 }]}>
                    <T size={9} color={C.muted} style={{ width: 22 }}>
                      SET
                    </T>
                    {width >= 500 && (
                      <T size={9} color={C.muted} style={{ flex: 1 }}>
                        PREVIOUS
                      </T>
                    )}
                    <T size={9} color={C.muted} style={{ flex: 1 }}>
                      {mode === 'timed' ? 'SECONDS' : mode === 'bodyweight' ? 'ADDED KG' : 'KG'}
                    </T>
                    {mode !== 'timed' && (
                      <T size={9} color={C.muted} style={{ flex: 1 }}>
                        REPS
                      </T>
                    )}
                    {!compactSets && <View style={{ width: 98 }} />}
                  </View>
                  {sets.map((set, index) => (
                    <View
                      key={set.id}
                      style={[
                        S.row,
                        { gap: 10, marginBottom: 10, flexWrap: compactSets ? 'wrap' : 'nowrap' },
                      ]}
                    >
                      <T size={12} weight="500" style={{ width: 22 }}>
                        {index + 1}
                      </T>
                      {width >= 500 && (
                        <T size={11} color={C.muted} style={{ flex: 1 }}>
                          {prev ? setDescription(prev) : '—'}
                        </T>
                      )}
                      <View style={{ flex: 1 }}>
                        <NumberField
                          accessibilityLabel={`${e.name} set ${index + 1} ${mode === 'timed' ? 'seconds' : 'weight'}`}
                          decimal={mode !== 'timed'}
                          value={mode === 'timed' ? set.seconds || 0 : set.weight}
                          editable={!set.done}
                          onChange={(value) =>
                            changeSet(
                              set.id,
                              mode === 'timed' ? { seconds: value } : { weight: value },
                            )
                          }
                        />
                      </View>
                      {mode !== 'timed' && (
                        <View style={{ flex: 1 }}>
                          <NumberField
                            accessibilityLabel={`${e.name} set ${index + 1} reps`}
                            value={set.reps}
                            editable={!set.done}
                            onChange={(value) => changeSet(set.id, { reps: value })}
                          />
                        </View>
                      )}
                      <View
                        style={[
                          S.row,
                          { gap: 10 },
                          compactSets && { width: '100%', justifyContent: 'flex-end' },
                        ]}
                      >
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityLabel={`Complete ${e.name} set ${index + 1}`}
                          accessibilityState={{ checked: set.done }}
                          aria-checked={set.done}
                          onPress={() => {
                            if (!set.done && !canCompleteSet(set))
                              return notify(
                                mode === 'timed'
                                  ? 'Enter a duration greater than zero.'
                                  : 'Enter at least one rep and a valid weight (zero for bodyweight).',
                              );
                            changeSet(set.id, { done: !set.done });
                            if (!set.done) setRestUntil(now + 90000);
                          }}
                          style={{
                            width: 44,
                            height: 44,
                            backgroundColor: set.done ? C.red : C.bg,
                            borderRadius: RADIUS.control,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon name="check" size={17} color={set.done ? C.white : '#B8B8C0'} />
                        </Pressable>
                        <IconButton
                          name="close"
                          label={`Remove ${e.name} set ${index + 1}`}
                          style={{ width: 44 }}
                          onPress={() =>
                            update((s) => ({
                              ...s,
                              workouts: s.workouts.map((w) =>
                                w.id === active.id
                                  ? { ...w, sets: w.sets.filter((item) => item.id !== set.id) }
                                  : w,
                              ),
                            }))
                          }
                        />
                      </View>
                    </View>
                  ))}
                  <Button
                    small
                    variant="ghost"
                    icon="plus"
                    onPress={() =>
                      update((s) => ({
                        ...s,
                        workouts: s.workouts.map((w) =>
                          w.id === active.id
                            ? {
                                ...w,
                                sets: [
                                  ...w.sets,
                                  { ...sets[sets.length - 1], id: uid(), done: false },
                                ],
                              }
                            : w,
                        ),
                      }))
                    }
                  >
                    Add a set
                  </Button>
                </Card>
              );
            })}
            <Button variant="secondary" icon="plus" onPress={() => setPicker(true)}>
              Add exercise
            </Button>
            {!!active.sets.length && (
              <Button
                variant="ghost"
                icon="layers"
                onPress={() => {
                  setReturnToStart(false);
                  setPlanEditor(planFromWorkout(active));
                }}
              >
                Save workout as split
              </Button>
            )}
            <ConfirmButton
              onConfirm={() => {
                update((s) => ({
                  ...s,
                  activeWorkoutId: null,
                  workouts: s.workouts.filter((w) => w.id !== active.id),
                }));
                setRestUntil(0);
              }}
            >
              Discard this workout
            </ConfirmButton>
          </View>
        ) : (
          <Card>
            <Empty
              icon="dumbbell"
              title="Ready when you are."
              description="Choose a workout to start logging your sets and reps. Your progress stays right here."
              action={<Button onPress={() => setStart(true)}>Start workout</Button>}
            />
          </Card>
        ))}
      {tab === 'History' && (
        <Card>
          <SectionTitle
            title="All the times you showed up"
            subtitle="A record of your finished workouts."
          />
          {history.map((w) => (
            <Pressable
              key={w.id}
              onPress={() => setDetail(w)}
              style={[
                S.between,
                { paddingVertical: 20, borderBottomWidth: 1, borderColor: C.line },
              ]}
            >
              <View style={[S.row, { gap: 13, flex: 1, minWidth: 0 }]}>
                <View
                  style={{ padding: 12, backgroundColor: C.redSoft, borderRadius: RADIUS.icon }}
                >
                  <Icon name="dumbbell" color={C.red} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T size={14} weight="600" lines={2}>
                    {w.title}
                  </T>
                  <T size={11} color={C.muted}>
                    {new Date(w.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}{' '}
                    · {w.sets.filter((s) => s.done).length} sets
                  </T>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T size={14} weight="500">
                  {volume(w)
                    ? `${volume(w).toLocaleString()} kg`
                    : `${w.sets.filter((set) => set.done).length} sets`}
                </T>
                <T size={10} color={C.muted}>
                  {volume(w) ? 'external volume' : 'completed'}
                </T>
              </View>
              <Icon name="chevron-right" size={16} />
            </Pressable>
          ))}
          {!history.length && (
            <Empty
              icon="dumbbell"
              title="Your first session is ahead."
              description="Finish a workout and it will appear here."
            />
          )}
        </Card>
      )}
      {start && (
        <WorkoutSetup
          selectedId={planId}
          onClose={() => setStart(false)}
          onStart={startWorkout}
          onEdit={(plan) => {
            setStart(false);
            setReturnToStart(true);
            setPlanEditor(plan || 'new');
          }}
        />
      )}
      {picker && (
        <Sheet
          visible
          onClose={() => setPicker(false)}
          title="Add a movement"
          subtitle="Choose an exercise or create your own."
        >
          <ExercisePicker onPick={addExercise} />
        </Sheet>
      )}
      {exerciseEditor && (
        <Sheet
          visible
          onClose={() => setExerciseEditor(null)}
          title={exerciseEditor === 'new' ? 'Create an exercise' : 'Edit exercise'}
          subtitle="Your movement, muscles, equipment, and tracking."
        >
          <ExerciseForm
            initial={exerciseEditor === 'new' ? undefined : exerciseEditor}
            initialMuscleId={newMuscleId}
            onCancel={() => setExerciseEditor(null)}
            onSave={(exercise) => {
              setExerciseEditor(null);
              setMuscle('All muscles');
              setLibraryTarget(undefined);
              setTab('Exercise library');
              setQuery(exercise.name);
              notify('Exercise saved to your library');
            }}
          />
        </Sheet>
      )}
      {planEditor && (
        <PlanEditor
          initial={planEditor === 'new' ? undefined : planEditor}
          onClose={() => {
            setPlanEditor(null);
            if (returnToStart) setStart(true);
          }}
          onSave={(plan) => {
            setPlanEditor(null);
            setPlanId(plan.id);
            notify('Split saved');
            if (returnToStart) setStart(true);
          }}
        />
      )}
      <Sheet
        visible={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.title || 'Workout'}
        subtitle={detail ? new Date(detail.at).toLocaleString() : ''}
      >
        {detail && (
          <>
            <T size={26} weight="600">
              {workoutSummary(detail)}
            </T>
            {detail.sets
              .filter((s) => s.done)
              .map((s, i) => (
                <View style={S.between} key={s.id}>
                  <T size={12} style={S.flex}>
                    {exercises.find((e) => e.id === s.exerciseId)?.name}
                  </T>
                  <T size={12} weight="500">
                    {setDescription(s)}
                  </T>
                </View>
              ))}
          </>
        )}
      </Sheet>
    </View>
  );
}
