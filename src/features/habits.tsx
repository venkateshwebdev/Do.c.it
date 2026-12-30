import { SectionRecapLink } from '@/components/life/section-recap-link';
import { RADIUS } from '@/components/life/radius';
import { useRouteCommand } from '@/components/life/route-command';
import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLife } from '@/data/store';
import { saveHabit, removeHabit } from '@/data/calendar';
import type { Habit } from '@/data/types';
import { dayKey, shiftedDay, streak, uid } from '@/lib/format';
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
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
export default function Habits() {
  const { C, S } = useTheme();
  const { state, update, toggleHabit, notify, today } = useLife();
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState<Habit | undefined>();
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [icon, setIcon] = useState('check-circle');
  const [error, setError] = useState('');
  const dates = Array.from({ length: 7 }, (_, i) => shiftedDay(i - 6));
  const done = state.habits.filter((h) => h.completions.includes(today)).length;
  const open = useCallback((h?: Habit) => {
    setEditing(h);
    setTitle(h?.title || '');
    setTarget(h?.target || '');
    setIcon(h?.icon || 'check-circle');
    setError('');
    setShow(true);
  }, []);
  const create = useCallback(() => open(), [open]);
  useRouteCommand({
    create: () => open(),
    edit: (id) => {
      const habit = state.habits.find((h) => h.id === id);
      if (habit) open(habit);
    },
  });
  const bestStreak = Math.max(0, ...state.habits.map((h) => streak(h.completions)));
  const save = () => {
    if (!title.trim() || !target.trim())
      return setError('Add a habit name and your daily intention.');
    const h: Habit = {
      id: editing?.id || uid(),
      title: title.trim(),
      target: target.trim(),
      icon,
      completions: editing?.completions || [],
      createdAt: editing?.createdAt || new Date().toISOString(),
    };
    update((s) => saveHabit(s, h));
    setShow(false);
    notify(editing ? 'Habit updated' : 'A new habit, a fresh start');
  };
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="HABITS & ROUTINES"
        title="Habits"
        subtitle="Small steps, every day."
        headerAction={{ icon: 'plus', label: 'New habit', onPress: create }}
      />
      <SectionRecapLink section="habits" label="Make a Habits card" />
      {!!state.habits.length && (
        <View style={[S.row, { gap: 10 }]}>
          <Badge red>
            {done} of {state.habits.length} today
          </Badge>
          <Badge>{bestStreak} day best streak</Badge>
        </View>
      )}
      {state.habits.map((h) => (
        <Card key={h.id} style={{ gap: 18 }}>
          <View style={S.between}>
            <View style={[S.row, { flex: 1, gap: 12 }]}>
              <View
                style={{
                  backgroundColor: C.redSoft,
                  width: 34,
                  height: 34,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: RADIUS.icon,
                }}
              >
                <Icon name={h.icon} color={C.red} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <T size={16} weight="600">
                  {h.title}
                </T>
                <T size={13} color={C.muted}>
                  {h.target}
                </T>
              </View>
            </View>
            <IconButton name="more" label={`Edit ${h.title}`} onPress={() => open(h)} />
          </View>
          <View style={{ flexDirection: 'row', gap: 3 }}>
            {dates.map((d) => {
              const date = dayKey(d),
                checked = h.completions.includes(date),
                before = date < dayKey(h.createdAt);
              return (
                <Pressable
                  key={date}
                  disabled={before}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${h.title}, ${date}`}
                  accessibilityState={{ checked, disabled: before }}
                  onPress={() => toggleHabit(h.id, date)}
                  style={{
                    flex: 1,
                    minHeight: 60,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    opacity: before ? 0.3 : 1,
                  }}
                >
                  <T size={11} color={C.muted}>
                    {d.toLocaleDateString('en-US', { weekday: 'narrow' })}
                  </T>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: RADIUS.icon,
                      borderWidth: date === today ? 1.5 : 0,
                      borderColor: C.red,
                      backgroundColor: checked ? C.red : C.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {checked ? (
                      <Icon name="check" color={C.white} size={16} />
                    ) : (
                      <T size={12}>{d.getDate()}</T>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Button
            variant={h.completions.includes(today) ? 'secondary' : 'primary'}
            icon="check"
            onPress={() => toggleHabit(h.id)}
          >
            {h.completions.includes(today) ? 'Done today' : 'Mark complete'}
          </Button>
        </Card>
      ))}
      {!state.habits.length && (
        <Card>
          <Empty
            icon="check-circle"
            title="Build your first habit"
            description="Choose something small. Track it one day at a time."
            action={<Button onPress={() => open()}>Create habit</Button>}
          />
        </Card>
      )}
      <Sheet
        visible={show}
        onClose={() => setShow(false)}
        title={editing ? 'Edit habit' : 'New habit'}
        subtitle="Make it easy to repeat."
      >
        <Field
          label="Habit name"
          placeholder="e.g. Read a little"
          value={title}
          onChangeText={setTitle}
        />
        <Field
          label="Your daily intention"
          placeholder="e.g. 20 pages, just for me"
          value={target}
          onChangeText={setTarget}
        />
        <T size={12} weight="600">
          Make it recognizable
        </T>
        <View style={S.wrap}>
          {[
            'check-circle',
            'dumbbell',
            'drop',
            'book',
            'sun',
            'moon',
            'heart',
            'target',
            'leaf',
            'waves',
          ].map((i) => (
            <Chip key={i} label="" icon={i} selected={icon === i} onPress={() => setIcon(i)} />
          ))}
        </View>
        {!!error && <T color={C.red}>{error}</T>}
        <Button icon="check" onPress={save}>
          {editing ? 'Save habit' : 'Make it a habit'}
        </Button>
        {editing && (
          <T size={12} color={C.muted}>
            Past dot-calendar days keep their recorded progress.
          </T>
        )}
        {editing && (
          <ConfirmButton
            onConfirm={() => {
              update((s) => removeHabit(s, editing.id));
              setShow(false);
            }}
          >
            Delete habit
          </ConfirmButton>
        )}
      </Sheet>
    </View>
  );
}
