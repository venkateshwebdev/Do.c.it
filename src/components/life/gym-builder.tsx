import { muscleTarget, muscleLabel } from '@/data/muscles';
import { MuscleSelector } from './muscle-selector';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Exercise, ExerciseTracking, WorkoutPlan, WorkoutPlanItem } from '@/data/types';
import { useLife } from '@/data/store';
import {
  exerciseLibrary,
  exerciseMode,
  planItem,
  PRESET_PLANS,
  searchExercises,
  TRACKING_LABELS,
} from '@/data/fitness';
import { uid } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  Chip,
  ConfirmButton,
  Field,
  IconButton,
  Sheet,
  T,
  useTheme,
} from './ui';
import { Icon } from './icon';

export function ExerciseForm({
  initial,
  initialMuscleId,
  onSave,
  onCancel,
}: {
  initial?: Exercise;
  initialMuscleId?: string;
  onSave: (exercise: Exercise) => void;
  onCancel: () => void;
}) {
  const { C, S } = useTheme();
  const { state, update } = useLife();
  const [name, setName] = useState(initial?.name || '');
  const [primaryId, setPrimaryId] = useState(initial?.primaryMuscleId || initialMuscleId);
  const [secondaryIds, setSecondaryIds] = useState<string[]>(initial?.secondaryMuscleIds || []);
  const [selecting, setSelecting] = useState<'primary' | 'secondary' | null>(null);
  const [muscle, setMuscle] = useState(
    initial?.muscle || muscleTarget(initialMuscleId)?.group || '',
  );
  const [secondary, setSecondary] = useState(initial?.secondary || '');
  const [equipment, setEquipment] = useState(initial?.equipment || '');
  const [cue, setCue] = useState(initial?.cue || '');
  const [tracking, setTracking] = useState<ExerciseTracking>(
    initial ? exerciseMode(initial) : 'bodyweight',
  );
  const [error, setError] = useState('');
  const used =
    !!initial &&
    (state.workouts.some((w) => w.sets.some((s) => s.exerciseId === initial.id)) ||
      (state.workoutPlans || []).some((p) => p.exercises.some((e) => e.exerciseId === initial.id)));
  const save = () => {
    if (!name.trim() || !muscle.trim())
      return setError('Enter an exercise name and a primary muscle.');
    if (
      exerciseLibrary(state).some(
        (e) => e.id !== initial?.id && e.name.trim().toLowerCase() === name.trim().toLowerCase(),
      )
    )
      return setError('That exercise name already exists. Use a name for this variation.');
    const exercise: Exercise = {
      id: initial?.id || uid(),
      name: name.trim(),
      muscle: muscle.trim(),
      secondary: secondary.trim(),
      equipment: equipment.trim() || 'None',
      cue: cue.trim(),
      tracking,
      primaryMuscleId: primaryId,
      secondaryMuscleIds: secondaryIds.filter((id) => id !== primaryId),
    };
    update((s) => ({
      ...s,
      customExercises: [...(s.customExercises || []).filter((e) => e.id !== exercise.id), exercise],
    }));
    onSave(exercise);
  };
  return (
    <View style={{ gap: 18 }}>
      <Field
        label="Exercise name"
        placeholder="e.g. Diamond push-up"
        value={name}
        onChangeText={setName}
        maxLength={100}
      />
      <View style={{ gap: 8 }}>
        <T size={12} weight="600">
          What do you track?
        </T>
        <View style={S.wrap}>
          {(Object.keys(TRACKING_LABELS) as ExerciseTracking[]).map((mode) => (
            <Chip
              key={mode}
              label={TRACKING_LABELS[mode]}
              selected={tracking === mode}
              onPress={() => !used && setTracking(mode)}
            />
          ))}
        </View>
        <T size={11} color={C.muted}>
          {used
            ? 'Tracking is fixed once an exercise is used. Create a variation for a different tracking type.'
            : tracking === 'bodyweight'
              ? 'Count reps. Added weight is optional; leave it at zero for bodyweight.'
              : tracking === 'timed'
                ? 'Record seconds for planks, holds, or other timed movements.'
                : 'Record external weight in kg and repetitions.'}
        </T>
      </View>
      <View style={{ gap: 10 }}>
        <T size={12} weight="600">
          Muscle map target
        </T>
        <Button
          variant="secondary"
          icon="target"
          label="Select primary muscle"
          onPress={() => setSelecting(selecting === 'primary' ? null : 'primary')}
        >
          {muscleLabel(primaryId) || 'Choose a specific muscle'}
        </Button>
        <T size={11} color={C.muted}>
          Your exercise will appear when you select this muscle on the map.
        </T>
        {selecting === 'primary' && (
          <MuscleSelector
            selected={primaryId ? [primaryId] : []}
            onSelect={(id) => {
              setPrimaryId(id);
              setMuscle(muscleTarget(id)!.group);
              setSecondaryIds(secondaryIds.filter((m) => m !== id));
              setSelecting(null);
            }}
          />
        )}
        <Field
          label="Muscle group / custom area"
          placeholder="Or enter your own area"
          value={muscle}
          maxLength={100}
          onChangeText={(value) => {
            setMuscle(value);
            if (value !== muscleTarget(primaryId)?.group) setPrimaryId(undefined);
          }}
        />
        <Button
          small
          variant="ghost"
          icon="plus"
          onPress={() => setSelecting(selecting === 'secondary' ? null : 'secondary')}
        >
          {secondaryIds.length
            ? `${secondaryIds.length} supporting muscles · edit`
            : 'Add supporting muscles'}
        </Button>
        {!!secondaryIds.length && (
          <T size={12} color={C.muted}>
            {secondaryIds.map(muscleLabel).join(' · ')}
          </T>
        )}
        {selecting === 'secondary' && (
          <View style={{ gap: 10 }}>
            <Button small variant="secondary" onPress={() => setSelecting(null)}>
              Done choosing muscles
            </Button>
            <MuscleSelector
              selected={secondaryIds}
              onSelect={(id) => {
                if (id !== primaryId)
                  setSecondaryIds(
                    secondaryIds.includes(id)
                      ? secondaryIds.filter((m) => m !== id)
                      : [...secondaryIds, id],
                  );
              }}
            />
          </View>
        )}
      </View>
      <Field
        label="Other muscles (optional)"
        placeholder="e.g. Triceps, shoulders"
        value={secondary}
        onChangeText={setSecondary}
        maxLength={200}
      />
      <Field
        label="Equipment (optional)"
        placeholder="None, bands, pull-up bar…"
        value={equipment}
        onChangeText={setEquipment}
        maxLength={100}
      />
      <Field
        label="Notes / form cues (optional)"
        multiline
        value={cue}
        onChangeText={setCue}
        maxLength={1000}
      />
      {!!error && (
        <T color={C.red} size={12}>
          {error}
        </T>
      )}
      <Button icon="check" onPress={save}>
        Save exercise
      </Button>
      <Button variant="ghost" onPress={onCancel}>
        Cancel
      </Button>
    </View>
  );
}

// Used within the current sheet, including creation, so native modals never stack.
export function ExercisePicker({
  onPick,
  onBack,
}: {
  onPick: (exercise: Exercise) => void;
  onBack?: () => void;
}) {
  const { C, S } = useTheme();
  const { state } = useLife();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [creating, setCreating] = useState(false);
  const library = exerciseLibrary(state);
  if (creating) return <ExerciseForm onCancel={() => setCreating(false)} onSave={onPick} />;
  const matches = searchExercises(library, query).filter(
    (e) =>
      filter === 'All' ||
      (filter === 'My exercises'
        ? state.customExercises?.some((custom) => custom.id === e.id)
        : filter === 'Bodyweight'
          ? exerciseMode(e) === 'bodyweight'
          : exerciseMode(e) === 'timed'),
  );
  return (
    <View style={{ gap: 14 }}>
      {onBack && (
        <Button variant="ghost" icon="chevron-left" onPress={onBack}>
          Back to split
        </Button>
      )}
      <Field
        placeholder="Search exercises, muscles, equipment…"
        value={query}
        onChangeText={setQuery}
      />
      <View style={S.wrap}>
        {['All', 'Bodyweight', 'Timed', 'My exercises'].map((f) => (
          <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>
      <Button variant="secondary" icon="plus" onPress={() => setCreating(true)}>
        Create custom exercise
      </Button>
      {matches.map((exercise) => (
        <Pressable
          key={exercise.id}
          accessibilityRole="button"
          accessibilityLabel={`Add ${exercise.name}`}
          onPress={() => onPick(exercise)}
          style={[
            S.between,
            {
              minHeight: 64,
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderColor: C.line,
              gap: 12,
            },
          ]}
        >
          <View style={{ flex: 1, gap: 3 }}>
            <T weight="600">{exercise.name}</T>
            <T size={11} color={C.muted}>
              {exercise.muscle} · {TRACKING_LABELS[exerciseMode(exercise)]}
            </T>
          </View>
          <Icon name="plus" color={C.red} />
        </Pressable>
      ))}
      {!matches.length && (
        <T color={C.muted} size={12}>
          No matching exercises. Create your own above.
        </T>
      )}
    </View>
  );
}

export function PlanEditor({
  initial,
  onClose,
  onSave,
}: {
  initial?: WorkoutPlan;
  onClose: () => void;
  onSave: (plan: WorkoutPlan) => void;
}) {
  const { C, S } = useTheme();
  const { state, update } = useLife();
  const existing = state.workoutPlans?.some((p) => p.id === initial?.id);
  const [id] = useState(() => (existing ? initial!.id : uid()));
  const [name, setName] = useState(
    initial ? `${initial.name}${initial.id.startsWith('preset:') ? ' custom' : ''}` : '',
  );
  const [notes, setNotes] = useState(initial?.notes || '');
  const [items, setItems] = useState(() => initial?.exercises.map((e) => ({ ...e })) || []);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const library = exerciseLibrary(state);
  const patch = (index: number, value: Partial<WorkoutPlanItem>) =>
    setItems((old) => old.map((e, i) => (i === index ? { ...e, ...value } : e)));
  const move = (index: number, delta: number) =>
    setItems((old) => {
      const next = [...old];
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      return next;
    });
  const save = () => {
    if (!name.trim()) return setError('Give your split a name.');
    if (!items.length) return setError('Add at least one exercise to this split.');
    if (
      items.some(
        (item) =>
          !Number.isInteger(item.sets) ||
          item.sets < 1 ||
          item.sets > 50 ||
          item.weight < 0 ||
          (exerciseMode(library.find((e) => e.id === item.exerciseId)!) === 'timed'
            ? !(item.seconds && item.seconds > 0)
            : !Number.isInteger(item.reps) || item.reps < 1),
      )
    )
      return setError('Use 1–50 sets and a positive rep or seconds target for each exercise.');
    const plan: WorkoutPlan = { id, name: name.trim(), notes: notes.trim(), exercises: items };
    update((s) => ({
      ...s,
      workoutPlans: [...(s.workoutPlans || []).filter((p) => p.id !== id), plan],
    }));
    onSave(plan);
  };
  return (
    <Sheet
      visible
      contentKey={picking ? 'picker' : 'plan'}
      onClose={picking ? () => setPicking(false) : onClose}
      title={picking ? 'Choose a movement' : existing ? 'Edit split' : 'Create a split'}
      subtitle={
        picking
          ? 'Pick from the library or create your own.'
          : 'Your order, sets, and targets. Reuse it anytime.'
      }
    >
      {picking ? (
        <ExercisePicker
          onBack={() => setPicking(false)}
          onPick={(exercise) => {
            if (items.some((e) => e.exerciseId === exercise.id))
              setError('Already in this split. Adjust its set count below.');
            else {
              setItems([...items, planItem(exercise)]);
              setError('');
            }
            setPicking(false);
          }}
        />
      ) : (
        <>
          <Field
            label="Split name"
            placeholder="e.g. Upper A, Calisthenics, Monday legs"
            value={name}
            onChangeText={setName}
            maxLength={100}
          />
          <Field
            label="Split notes (optional)"
            placeholder="Days, rest periods, or your own reminders"
            value={notes}
            onChangeText={setNotes}
            maxLength={1000}
            multiline
          />
          {items.map((item, index) => {
            const exercise = library.find((e) => e.id === item.exerciseId)!;
            const mode = exerciseMode(exercise);
            return (
              <Card key={item.exerciseId} style={{ gap: 12, padding: 14, backgroundColor: C.bg }}>
                <View style={[S.between, { gap: 8 }]}>
                  <View style={{ flex: 1 }}>
                    <T weight="600">
                      {index + 1}. {exercise.name}
                    </T>
                    <T size={11} color={C.muted}>
                      {exercise.muscle} · {TRACKING_LABELS[mode]}
                    </T>
                  </View>
                  <IconButton
                    name="close"
                    label={`Remove ${exercise.name} from split`}
                    onPress={() => setItems(items.filter((_, i) => i !== index))}
                  />
                </View>
                <View style={[S.row, { gap: 10 }]}>
                  <View style={{ flex: 1 }}>
                    <NumberField
                      label="Sets"
                      accessibilityLabel={`${exercise.name} target sets`}
                      value={item.sets}
                      onChange={(sets) => patch(index, { sets })}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <NumberField
                      label={mode === 'timed' ? 'Seconds' : 'Reps'}
                      accessibilityLabel={`${exercise.name} target ${mode === 'timed' ? 'seconds' : 'reps'}`}
                      value={mode === 'timed' ? item.seconds || 0 : item.reps}
                      onChange={(value) =>
                        patch(index, mode === 'timed' ? { seconds: value } : { reps: value })
                      }
                    />
                  </View>
                </View>
                {mode !== 'timed' && (
                  <NumberField
                    label={mode === 'bodyweight' ? 'Added kg (optional)' : 'Weight (kg)'}
                    accessibilityLabel={`${exercise.name} target weight`}
                    value={item.weight}
                    decimal
                    onChange={(weight) => patch(index, { weight })}
                  />
                )}
                <View style={[S.row, { justifyContent: 'flex-end' }]}>
                  {index > 0 && (
                    <IconButton
                      name="chevron-left"
                      label={`Move ${exercise.name} earlier`}
                      onPress={() => move(index, -1)}
                    />
                  )}
                  {index < items.length - 1 && (
                    <IconButton
                      name="chevron-right"
                      label={`Move ${exercise.name} later`}
                      onPress={() => move(index, 1)}
                    />
                  )}
                </View>
              </Card>
            );
          })}
          <Button variant="secondary" icon="plus" onPress={() => setPicking(true)}>
            Add exercise to split
          </Button>
          {!!error && (
            <T color={C.red} size={12}>
              {error}
            </T>
          )}
          <Button icon="check" onPress={save}>
            Save split
          </Button>
          {existing && (
            <ConfirmButton
              onConfirm={() => {
                update((s) => ({ ...s, workoutPlans: s.workoutPlans.filter((p) => p.id !== id) }));
                onClose();
              }}
            >
              Delete split
            </ConfirmButton>
          )}
        </>
      )}
    </Sheet>
  );
}

export function WorkoutSetup({
  selectedId,
  onClose,
  onStart,
  onEdit,
}: {
  selectedId?: string;
  onClose: () => void;
  onStart: (title: string, items: WorkoutPlanItem[]) => void;
  onEdit: (plan?: WorkoutPlan) => void;
}) {
  const { C, S } = useTheme();
  const { state } = useLife();
  const plans = [...(state.workoutPlans || []), ...PRESET_PLANS];
  const [id, setId] = useState(selectedId || 'empty');
  const selected = plans.find((p) => p.id === id);
  const [title, setTitle] = useState(selected?.name || 'My workout');
  const library = exerciseLibrary(state);
  return (
    <Sheet
      visible
      onClose={onClose}
      title="Start a workout"
      subtitle="Start empty or use a split you can make your own."
    >
      <View style={S.wrap}>
        <Chip
          label="Empty workout"
          selected={id === 'empty'}
          onPress={() => {
            setId('empty');
            setTitle('My workout');
          }}
        />
        {plans.map((p) => (
          <Chip
            key={p.id}
            label={p.name}
            selected={p.id === id}
            onPress={() => {
              setId(p.id);
              setTitle(p.name);
            }}
          />
        ))}
      </View>
      <Field label="Workout name" value={title} onChangeText={setTitle} maxLength={100} />
      {selected ? (
        <>
          {!!selected.notes && (
            <T size={12} color={C.muted}>
              {selected.notes}
            </T>
          )}
          {selected.exercises.map((item) => {
            const e = library.find((e) => e.id === item.exerciseId)!;
            return (
              <View style={[S.between, { gap: 12 }]} key={item.exerciseId}>
                <View style={{ flex: 1 }}>
                  <T weight="500">{e.name}</T>
                  <T size={11} color={C.muted}>
                    {e.muscle} ·{' '}
                    {exerciseMode(e) === 'timed' ? `${item.seconds} sec` : `${item.reps} reps`}
                  </T>
                </View>
                <Badge>{item.sets} sets</Badge>
              </View>
            );
          })}
          <Button variant="secondary" icon="edit" onPress={() => onEdit(selected)}>
            {id.startsWith('preset:') ? 'Customize this split' : 'Edit this split'}
          </Button>
        </>
      ) : (
        <T size={12} color={C.muted}>
          Add any exercise as you go, including movements you create yourself.
        </T>
      )}
      <Button variant="ghost" icon="plus" onPress={() => onEdit()}>
        Create a split
      </Button>
      <Button
        icon="play"
        disabled={!title.trim()}
        onPress={() => onStart(title, selected?.exercises || [])}
      >
        Start workout
      </Button>
    </Sheet>
  );
}

export function NumberField({
  label,
  accessibilityLabel,
  value,
  onChange,
  editable = true,
  decimal = false,
}: {
  label?: string;
  accessibilityLabel?: string;
  value: number;
  onChange: (value: number) => void;
  editable?: boolean;
  decimal?: boolean;
}) {
  const [draft, setDraft] = useState(() => String(value || ''));
  return (
    <Field
      label={label}
      accessibilityLabel={accessibilityLabel || label}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      value={draft}
      placeholder="0"
      editable={editable}
      maxLength={8}
      onChangeText={(next) => {
        if ((decimal ? /^\d*\.?\d*$/ : /^\d*$/).test(next) && Number.isFinite(Number(next))) {
          setDraft(next);
          onChange(Number(next));
        }
      }}
    />
  );
}
