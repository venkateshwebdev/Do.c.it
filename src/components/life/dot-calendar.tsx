import { RADIUS } from './radius';
import { dayKey, duration, entryIcon } from '@/lib/format';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLife } from '@/data/store';
import {
  calendarDate,
  dayProgress,
  dotStreak,
  offsetDay,
  removeDailyGoal,
  saveDailyGoal,
  setDayHabits,
  toggleDailyGoal,
  type DotStatus,
} from '@/data/calendar';
import { useGo } from './shell';
import {
  Badge,
  Button,
  Card,
  ConfirmButton,
  Field,
  IconButton,
  SectionTitle,
  Sheet,
  T,
  useTheme,
} from './ui';
import { Icon } from './icon';

export function DayDot({
  status,
  done = 0,
  total = 0,
  size = 22,
}: {
  status: DotStatus;
  done?: number;
  total?: number;
  size?: number;
}) {
  const { C } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        borderWidth: status === 'complete' ? 0 : 1.5,
        borderColor: status === 'partial' ? C.red : C.subtle,
        backgroundColor:
          status === 'complete' ? C.red : status === 'partial' ? C.redSoft : 'transparent',
        opacity: status === 'planned' ? 0.35 : 1,
      }}
    >
      {status === 'partial' && (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            width: '100%',
            height: `${Math.max(15, (done / Math.max(1, total)) * 100)}%`,
            backgroundColor: C.red,
          }}
        />
      )}
    </View>
  );
}
export function dotLabel(status: DotStatus, done: number, total: number) {
  return status === 'planned'
    ? `${total} planned items`
    : !total
      ? 'No goals planned'
      : status === 'complete'
        ? `All ${total} complete`
        : `${done} of ${total} complete`;
}
export function CalendarDayButton({
  date,
  weekday = false,
  onPress,
}: {
  date: string;
  weekday?: boolean;
  onPress: () => void;
}) {
  const { C } = useTheme();
  const { state, today } = useLife();
  const { status, done, total } = dayProgress(state, date, today);
  const isToday = date === today;
  const label = calendarDate(date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isToday ? 'Today, ' : ''}${label}, ${dotLabel(status, done, total)}`}
      onPress={onPress}
      style={({ pressed }) => ({
        width: `${100 / 7}%`,
        minHeight: weekday ? 80 : 64,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        borderRadius: RADIUS.icon,
        backgroundColor: pressed ? C.redSoft : 'transparent',
      })}
    >
      {weekday && (
        <T size={10} color={C.muted}>
          {calendarDate(date).toLocaleDateString('en-US', { weekday: 'narrow' })}
        </T>
      )}
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          borderWidth: isToday ? 1.5 : 0,
          borderColor: C.red,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <DayDot status={status} done={done} total={total} />
      </View>
      <T size={11} weight={isToday ? '700' : '400'} color={isToday ? C.red : C.muted}>
        {calendarDate(date).getDate()}
      </T>
    </Pressable>
  );
}
export function DotLegend() {
  const { C, S } = useTheme();
  return (
    <View style={[S.wrap, { columnGap: 16, rowGap: 8 }]}>
      {(
        [
          ['complete', 'All done'],
          ['partial', 'Some done'],
          ['pending', 'Not done'],
        ] as const
      ).map(([status, label]) => (
        <View key={status} style={[S.row, { gap: 6 }]}>
          <DayDot status={status} size={10} done={1} total={2} />
          <T size={10} color={C.muted}>
            {label}
          </T>
        </View>
      ))}
    </View>
  );
}
export function DotCalendarPreview() {
  const { C, S } = useTheme();
  const { state, today } = useLife();
  const go = useGo();
  const [selected, setSelected] = useState<string | null>(null);
  const progress = dayProgress(state, today, today);
  const streak = dotStreak(state, today);
  return (
    <>
      <Card style={{ gap: 18, padding: 18 }}>
        <View style={S.between}>
          <T size={10} color={C.muted} weight="600" style={{ letterSpacing: 1.6 }}>
            TODAY’S PULSE
          </T>
          <Button small variant="ghost" label="Open dot calendar" onPress={() => go('/calendar')}>
            Calendar ↗
          </Button>
        </View>
        <View style={{ gap: 6 }}>
          <T size={26} weight="700" style={{ letterSpacing: -0.8 }}>
            {progress.status === 'complete'
              ? 'A day well done.'
              : progress.total
                ? 'One thing at a time.'
                : 'Make today count.'}
          </T>
          <View style={[S.between, { flexWrap: 'wrap' }]}>
            <T size={12} color={C.muted}>
              {progress.total
                ? `${progress.done} of ${progress.total} intentions complete`
                : 'Small actions. A little more you.'}
            </T>
            {streak > 0 && <Badge red>{streak} day streak</Badge>}
          </View>
        </View>
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: C.bg,
            borderRadius: RADIUS.control,
            paddingVertical: 8,
          }}
        >
          {Array.from({ length: 7 }, (_, i) => offsetDay(today, i - 6)).map((date) => (
            <CalendarDayButton key={date} date={date} weekday onPress={() => setSelected(date)} />
          ))}
        </View>
        <Button small variant="secondary" icon="arrow-right" onPress={() => setSelected(today)}>
          {progress.total ? 'Open today’s checklist' : 'Set today’s goals'}
        </Button>
      </Card>
      {selected && (
        <DayChecklist key={selected} date={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}
function CheckRow({
  title,
  subtitle,
  checked,
  disabled,
  onPress,
  label,
  strikeThrough = true,
}: {
  title: string;
  subtitle?: string;
  checked: boolean;
  disabled?: boolean;
  onPress: () => void;
  label: string;
  strikeThrough?: boolean;
}) {
  const { C, S } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      disabled={disabled}
      onPress={onPress}
      style={[S.row, { flex: 1, minHeight: 52, gap: 12, opacity: disabled ? 0.65 : 1 }]}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: RADIUS.small,
          borderWidth: 1.5,
          borderColor: checked ? C.red : C.subtle,
          backgroundColor: checked ? C.red : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked && <Icon name="check" color={C.white} size={17} />}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T
          size={14}
          weight="500"
          style={{ textDecorationLine: checked && strikeThrough ? 'line-through' : 'none' }}
        >
          {title}
        </T>
        {!!subtitle && (
          <T size={11} color={C.muted}>
            {subtitle}
          </T>
        )}
      </View>
    </Pressable>
  );
}
export function DayChecklist({ date, onClose }: { date: string; onClose: () => void }) {
  const { C, S } = useTheme();
  const { state, today, update, toggleHabit, notify } = useLife();
  const go = useGo();
  const { day, total, done, status } = dayProgress(state, date, today);
  const future = date > today;
  const past = date < today;
  const [editingHistory, setEditingHistory] = useState(false);
  const readOnly = past && !editingHistory;
  const moments = state.entries
    .filter((entry) => dayKey(entry.at) === date)
    .sort((a, b) => b.at.localeCompare(a.at));
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<string>();
  const [error, setError] = useState('');
  const save = () => {
    if (readOnly) return;
    if (!title.trim()) return setError('Give this daily goal a name.');
    if (!editing && day.goals.length >= 100)
      return setError('This day already has 100 goals. Edit an existing one.');
    update((s) => saveDailyGoal(s, date, title, editing, today));
    setTitle('');
    setEditing(undefined);
    setError('');
    notify(editing ? 'Daily goal updated' : 'Daily goal added');
  };
  const announce = (nextDone: number) => {
    if (total > 0 && nextDone === total) notify('All done. Your dot is filled.');
  };
  return (
    <Sheet
      visible
      onClose={onClose}
      title={
        date === today
          ? 'Today’s dot'
          : calendarDate(date).toLocaleDateString('en-US', { weekday: 'long' })
      }
      subtitle={calendarDate(date).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })}
    >
      <View
        style={[S.row, { gap: 14, padding: 16, borderRadius: RADIUS.card, backgroundColor: C.bg }]}
      >
        <DayDot status={status} done={done} total={total} size={36} />
        <View style={{ flex: 1, gap: 3 }}>
          <T size={17} weight="600">
            {dotLabel(status, done, total)}
          </T>
          <T size={12} color={C.muted}>
            {future
              ? 'Plan ahead. Check items off when the day arrives.'
              : status === 'complete'
                ? 'You did what you set out to do.'
                : 'Your dot fills when every counted item is complete.'}
          </T>
        </View>
      </View>
      {past && (
        <View style={{ gap: 10 }}>
          <T size={12} color={C.muted}>
            {readOnly
              ? 'You’re viewing a past day. Edit only if you need to correct its history.'
              : 'Editing this day’s history. Changes are saved as you make them.'}
          </T>
          <Button
            small
            variant="secondary"
            icon={readOnly ? 'edit' : 'check'}
            onPress={() => {
              setEditingHistory(!editingHistory);
              setEditing(undefined);
              setTitle('');
              setError('');
            }}
          >
            {readOnly ? 'Edit this day' : 'Done editing'}
          </Button>
        </View>
      )}
      <View style={{ gap: 8 }}>
        <SectionTitle title="Daily goals" subtitle="Small things you want to finish on this day." />
        {day.goals.map((goal) => (
          <View key={goal.id} style={[S.row, { gap: 6 }]}>
            <CheckRow
              title={goal.title}
              label={`Daily goal: ${goal.title}`}
              checked={goal.done && !future}
              disabled={future || readOnly}
              onPress={() => {
                update((s) => toggleDailyGoal(s, date, goal.id, today));
                announce(done + (goal.done ? -1 : 1));
              }}
            />
            {!readOnly && (
              <IconButton
                name="edit"
                label={`Edit daily goal: ${goal.title}`}
                onPress={() => {
                  setEditing(goal.id);
                  setTitle(goal.title);
                  setError('');
                }}
              />
            )}
          </View>
        ))}
        {!day.goals.length && (
          <T size={12} color={C.muted}>
            {readOnly
              ? 'No daily goals were recorded for this day.'
              : 'No daily goals yet. Add your first one below.'}
          </T>
        )}
      </View>
      <View style={{ gap: 10, paddingTop: 10, borderTopWidth: 1, borderColor: C.line }}>
        {!readOnly ? (
          <CheckRow
            title="Count daily habits"
            subtitle="Include habits in this day’s dot."
            label="Count daily habits for this day"
            checked={day.includeHabits}
            strikeThrough={false}
            onPress={() => update((s) => setDayHabits(s, date, !day.includeHabits, today))}
          />
        ) : (
          <SectionTitle
            title="Daily habits"
            subtitle={
              day.includeHabits
                ? 'Habits counted for this day.'
                : 'Habits were not counted for this day.'
            }
          />
        )}
        {day.includeHabits &&
          day.habits?.map((habit) => (
            <CheckRow
              key={habit.id}
              title={habit.title}
              subtitle={habit.target}
              label={`Daily habit: ${habit.title}`}
              checked={habit.done}
              disabled={future || readOnly}
              onPress={() => {
                toggleHabit(habit.id, date);
                announce(done + (habit.done ? -1 : 1));
              }}
            />
          ))}
        {readOnly && day.includeHabits && !day.habits?.length && (
          <T size={12} color={C.muted}>
            No habits were recorded for this day.
          </T>
        )}
        {!readOnly && day.includeHabits && !day.habits?.length && (
          <Button
            small
            variant="ghost"
            onPress={() => {
              onClose();
              go('/habits');
            }}
          >
            Create a daily habit
          </Button>
        )}
      </View>
      {!readOnly && (
        <View style={{ gap: 12, paddingTop: 16, borderTopWidth: 1, borderColor: C.line }}>
          <Field
            label={editing ? 'Edit daily goal' : 'New daily goal'}
            placeholder="e.g. Finish my workout"
            value={title}
            maxLength={120}
            onChangeText={setTitle}
            onSubmitEditing={save}
            returnKeyType="done"
          />
          {!!error && (
            <T size={12} color={C.red}>
              {error}
            </T>
          )}
          <Button icon={editing ? 'check' : 'plus'} onPress={save}>
            {editing ? 'Save daily goal' : 'Add daily goal'}
          </Button>
          {editing && (
            <>
              <Button
                variant="ghost"
                onPress={() => {
                  setEditing(undefined);
                  setTitle('');
                  setError('');
                }}
              >
                Cancel editing
              </Button>
              <ConfirmButton
                onConfirm={() => {
                  update((s) => removeDailyGoal(s, date, editing, today));
                  setEditing(undefined);
                  setTitle('');
                }}
              >
                Delete daily goal
              </ConfirmButton>
            </>
          )}
        </View>
      )}
      {!future && (
        <View style={{ gap: 10 }}>
          <SectionTitle
            title="Recorded moments"
            subtitle={`${moments.length} ${moments.length === 1 ? 'entry' : 'entries'} on this day`}
          />
          {moments.slice(0, 30).map((entry) => (
            <Pressable
              key={entry.id}
              accessibilityRole="button"
              accessibilityLabel={`Open record: ${entry.title}`}
              onPress={() => {
                onClose();
                go(`/timeline?entry=${encodeURIComponent(entry.id)}`);
              }}
              style={[S.row, { minHeight: 48, gap: 10 }]}
            >
              <Icon name={entryIcon(entry)} color={C.red} />
              <View style={{ flex: 1 }}>
                <T size={14}>{entry.title}</T>
                <T size={11} color={C.muted}>
                  {new Date(entry.at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {entry.duration ? ` · ${duration(entry.duration)}` : ''}
                </T>
              </View>
              <Icon name="chevron-right" size={16} />
            </Pressable>
          ))}
        </View>
      )}
    </Sheet>
  );
}
