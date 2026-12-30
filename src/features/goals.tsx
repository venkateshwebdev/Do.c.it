import { RADIUS } from '@/components/life/radius';
import { CountdownSection, useCountdowns } from '@/components/life/countdowns';
import { removeGoalWithCountdowns } from '@/data/countdowns';
import { validDayKey } from '@/data/calendar';
import { useRouteCommand } from '@/components/life/route-command';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import type { Goal, Space } from '@/data/types';
import { useLife, useNow } from '@/data/store';
import { SPACES } from '@/data/catalog';
import { dayKey, shiftedDay, uid } from '@/lib/format';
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
  Progress,
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { useGo } from '@/components/life/shell';
export default function Goals() {
  const { C, S } = useTheme();
  const go = useGo();
  const { state, update, notify } = useLife();
  const now = useNow();
  const openCountdown = useCountdowns();
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState<Goal | undefined>();
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('0');
  const [unit, setUnit] = useState('');
  const [startDate, setStartDate] = useState(dayKey());
  const [deadline, setDeadline] = useState(dayKey(shiftedDay(90)));
  const [space, setSpace] = useState<Space>('personal');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All goals');
  const open = useCallback((g?: Goal) => {
    setEditing(g);
    setTitle(g?.title || '');
    setTarget(g?.target.toString() || '');
    setCurrent(g?.current.toString() || '0');
    setUnit(g?.unit || '');
    setStartDate(g ? g.startDate || dayKey(g.deadline) : dayKey());
    setDeadline(g ? dayKey(g.deadline) : dayKey(shiftedDay(90)));
    setSpace(g?.space || 'personal');
    setError('');
    setShow(true);
  }, []);
  const create = useCallback(() => open(), [open]);
  useRouteCommand({
    create: () => open(),
    edit: (id) => {
      const goal = state.goals.find((g) => g.id === id);
      if (goal) open(goal);
    },
  });
  const save = () => {
    const d = new Date(`${deadline}T12:00:00`);
    if (!title.trim() || !unit.trim())
      return setError('Give your goal a name and a unit, like books or workouts.');
    if (!Number.isFinite(+target) || +target <= 0 || !Number.isFinite(+current) || +current < 0)
      return setError('Use a target above zero and a nonnegative current value.');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
      Number.isNaN(d.getTime()) ||
      dayKey(d) !== deadline
    )
      return setError('Use a valid deadline in YYYY-MM-DD format.');
    if (!validDayKey(startDate) || startDate > deadline)
      return setError('Use a real start date on or before the target date.');
    const g: Goal = {
      id: editing?.id || uid(),
      title: title.trim(),
      target: +target,
      current: +current,
      unit: unit.trim(),
      space,
      deadline: d.toISOString(),
      startDate,
    };
    update((s) => ({
      ...s,
      goals: editing ? s.goals.map((item) => (item.id === g.id ? g : item)) : [...s.goals, g],
    }));
    setShow(false);
    notify('Your intention is saved');
  };
  const goals = state.goals.filter(
    (g) =>
      filter === 'All goals' ||
      (filter === 'In progress' ? g.current < g.target : g.current >= g.target),
  );
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="GOALS & MILESTONES"
        title="Goals"
        subtitle="Track what you’re working toward."
        headerAction={{ icon: 'plus', label: 'Create a goal', onPress: create }}
      />

      <Button variant="ghost" icon="calendar" onPress={() => go('/calendar')}>
        Daily goals & dot calendar
      </Button>
      <View style={S.wrap}>
        {['All goals', 'In progress', 'Completed'].map((f) => (
          <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
        {goals.map((g) => {
          const progress = g.current / g.target;
          const days = Math.ceil((new Date(g.deadline).getTime() - now) / 86400000);
          return (
            <Card key={g.id} style={{ flexGrow: 1, flexBasis: '100%', minWidth: 0, gap: 18 }}>
              <View style={S.between}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: RADIUS.icon,
                    backgroundColor: C.redSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon
                    name={SPACES.find((s) => s.id === g.space)?.icon || 'target'}
                    color={C.red}
                  />
                </View>
                <IconButton name="more" label={`Edit ${g.title}`} onPress={() => open(g)} />
              </View>
              <View style={{ gap: 5 }}>
                <Badge>{g.space.toUpperCase()}</Badge>
                <T size={20} weight="600">
                  {g.title}
                </T>
                <T size={11} color={C.muted}>
                  {progress >= 1
                    ? 'You made it. Take a moment to celebrate.'
                    : days < 0
                      ? `Target date passed · ${new Date(g.deadline).toLocaleDateString()}`
                      : `${days} days to make it happen`}
                </T>
              </View>
              <View style={S.between}>
                <T size={26} weight="600">
                  {g.current.toLocaleString()}
                  <T color={C.muted} size={13}>
                    {' '}
                    / {g.target.toLocaleString()} {g.unit}
                  </T>
                </T>
              </View>
              <Progress value={progress} height={6} />
              <View style={S.between}>
                <T color={C.muted} size={11}>
                  {Math.round(progress * 100)}% of the way there
                </T>
                {progress >= 1 && <Icon name="check-circle" color={C.red} size={16} />}
              </View>
              <CountdownSection target={`goal:${g.id}`} position="top" />
              <Button
                small
                variant="ghost"
                icon="clock"
                onPress={() =>
                  openCountdown({ kind: 'edit', goalId: g.id, target: `goal:${g.id}` })
                }
              >
                Add countdown
              </Button>
              <CountdownSection target={`goal:${g.id}`} position="bottom" />
              <Button variant="secondary" icon="edit" onPress={() => open(g)}>
                Update progress
              </Button>
            </Card>
          );
        })}
      </View>
      {!goals.length && (
        <Card>
          <Empty
            icon="target"
            title="Something to look forward to."
            description="Pick one thing you’d love to work toward. Start as small as you like."
            action={<Button onPress={() => open()}>Create a goal</Button>}
          />
        </Card>
      )}
      <Sheet
        visible={show}
        onClose={() => setShow(false)}
        title={editing ? 'A little progress goes a long way.' : 'What’s on your horizon?'}
        subtitle="Choose your own measure of progress."
      >
        <Field
          label="Your goal"
          placeholder="e.g. Read 12 good books"
          value={title}
          onChangeText={setTitle}
        />
        <View style={S.wrap}>
          {SPACES.map((s) => (
            <Chip
              key={s.id}
              label={s.id}
              icon={s.icon}
              selected={space === s.id}
              onPress={() => setSpace(s.id)}
            />
          ))}
        </View>
        <View style={[S.row, { gap: 12 }]}>
          <View style={S.flex}>
            <Field
              label="Current progress"
              keyboardType="decimal-pad"
              value={current}
              onChangeText={setCurrent}
            />
          </View>
          <View style={S.flex}>
            <Field
              label="Target"
              keyboardType="decimal-pad"
              value={target}
              onChangeText={setTarget}
              placeholder="12"
            />
          </View>
        </View>
        <Field
          label="Unit"
          placeholder="books, workouts, kilometres…"
          value={unit}
          onChangeText={setUnit}
        />
        <Field label="Start date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <Field label="Target date (YYYY-MM-DD)" value={deadline} onChangeText={setDeadline} />
        {!!error && (
          <T color={C.red} size={12}>
            {error}
          </T>
        )}
        <Button icon="check" onPress={save}>
          Save my intention
        </Button>
        {editing && (
          <ConfirmButton
            onConfirm={() => {
              update((s) => removeGoalWithCountdowns(s, editing.id));
              setShow(false);
            }}
          >
            Delete goal
          </ConfirmButton>
        )}
      </Sheet>
    </View>
  );
}
