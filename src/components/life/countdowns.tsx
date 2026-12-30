import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FlatList, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useLife } from '@/data/store';
import { defaultGuilt } from '@/data/guilt';
import { Icon } from './icon';
import type { PageHeadingAction } from './page-heading';
import type { Countdown, LifeState } from '@/data/types';
import {
  countdownError,
  pageCountdowns,
  moveCountdown,
  countdownProgress,
  countdownTargets,
  countdownYear,
  countdownYears,
  pinCountdown,
  resolveCountdown,
} from '@/data/countdowns';
import { dayKey, shiftedDay, uid } from '@/lib/format';
import {
  Button,
  Card,
  Chip,
  ConfirmButton,
  Field,
  IconButton,
  Progress,
  SectionTitle,
  Sheet,
  T,
  useTheme,
} from './ui';

type PageControlsPane = {
  kind: 'manage';
  target?: string;
  title?: string;
  action?: PageHeadingAction;
};
type Pane =
  | PageControlsPane
  | { kind: 'edit'; id?: string; target?: string; goalId?: string; returnTo?: PageControlsPane }
  | { kind: 'chart'; countdown: Countdown };
const CountdownContext = createContext<(pane: Pane) => void>(() => {});
export const useCountdowns = () => useContext(CountdownContext);
const blank = (): Countdown => ({
  id: uid(),
  title: '',
  source: 'custom',
  startDate: dayKey(),
  endDate: dayKey(shiftedDay(30)),
  current: 0,
  target: 0,
  unit: '',
  pins: [],
});
export const lifeCountdown = (state: LifeState): Countdown =>
  resolveCountdown(
    { ...blank(), id: 'life-chart', title: 'Your life in days', source: 'life' },
    state,
  );

export function CountdownProvider({ children }: { children: React.ReactNode }) {
  const [pane, setPane] = useState<Pane | null>(null);
  const { state } = useLife();
  const { C, S } = useTheme();
  const pendingAction = useRef<(() => void) | null>(null);
  const finishAction = () => {
    const action = pendingAction.current;
    pendingAction.current = null;
    action?.();
  };
  const chooseAction = (action: () => void) => {
    pendingAction.current = action;
    setPane(null);
    // iOS must dismiss this native modal before presenting a page-specific editor.
    if (Platform.OS !== 'ios') setTimeout(finishAction, 320);
  };
  const title =
    pane?.kind === 'chart'
      ? pane.countdown.title
      : pane?.kind === 'manage'
        ? 'Page controls'
        : pane?.id
          ? 'Edit countdown'
          : 'New countdown';
  return (
    <CountdownContext.Provider value={setPane}>
      {children}
      <Sheet
        visible={!!pane}
        title={title}
        subtitle={
          pane?.kind === 'chart'
            ? 'Scroll through your timeline. One dot is one day.'
            : pane?.kind === 'manage'
              ? pane.title || countdownTargets(state).find((o) => o.target === pane.target)?.label
              : undefined
        }
        onClose={() => setPane(null)}
        onDismiss={finishAction}
        scrollable={pane?.kind !== 'chart'}
        contentKey={pane ? `${pane.kind}:${'id' in pane ? pane.id : ''}` : ''}
        wide={pane?.kind === 'chart'}
      >
        {pane?.kind === 'manage' && (
          <>
            {pane.action && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={pane.action.label}
                onPress={() => chooseAction(pane.action!.onPress)}
                style={({ pressed }) => [
                  S.row,
                  {
                    gap: 12,
                    minHeight: 52,
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderColor: C.line,
                    backgroundColor: pressed ? C.bg : 'transparent',
                  },
                ]}
              >
                <Icon name={pane.action.icon} size={20} color={C.muted} />
                <T weight="600" style={{ flex: 1 }}>
                  {pane.action.label}
                </T>
                <Icon name="chevron-right" size={16} color={C.muted} />
              </Pressable>
            )}
            {pane.target && (
              <PageCountdownEditor
                target={pane.target}
                open={(next) => setPane(next.kind === 'edit' ? { ...next, returnTo: pane } : next)}
              />
            )}
          </>
        )}
        {pane?.kind === 'edit' && (
          <CountdownEditor
            key={pane.id || `new:${pane.goalId || ''}`}
            countdown={(state.countdowns || []).find((c) => c.id === pane.id)}
            target={pane.target}
            goalId={pane.goalId}
            onDone={() =>
              setPane(
                pane.returnTo || (pane.target ? { kind: 'manage', target: pane.target } : null),
              )
            }
          />
        )}
        {pane?.kind === 'chart' && (
          <CountdownChart countdown={resolveCountdown(pane.countdown, state)} />
        )}
      </Sheet>
    </CountdownContext.Provider>
  );
}

export function CountdownSection({
  target,
  position,
}: {
  target: string;
  position: 'top' | 'bottom';
}) {
  const { state } = useLife();
  const cards = pageCountdowns(state, target, position);
  if (!cards.length) return null;
  return (
    <View style={{ gap: 12, marginBottom: 20 }}>
      {cards.map((c) => (
        <CountdownCard key={c.id} countdown={c} />
      ))}
    </View>
  );
}
export function CountdownCard({ countdown }: { countdown: Countdown }) {
  const { C, S } = useTheme();
  const { state, today } = useLife();
  const open = useCountdowns();
  const c = resolveCountdown(countdown, state);
  const progress = countdownProgress(c.startDate, c.endDate, today);
  const missingLife = c.source === 'life' && !state.profile.lifeHorizon;
  const achievement = c.target > 0 ? Math.min(1, c.current / c.target) : null;
  return (
    <Card style={{ gap: 10, borderLeftWidth: 3, borderLeftColor: C.red }}>
      <View style={S.between}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${c.title} chart`}
          onPress={() => open({ kind: 'chart', countdown: c })}
          disabled={missingLife}
          style={{ flex: 1, gap: 3 }}
        >
          <T size={16} weight="600">
            {c.title}
          </T>
          <T size={12} color={C.muted}>
            {missingLife
              ? "Set up your birthday in What's left."
              : `${c.startDate.replaceAll('-', '‑')} → ${c.endDate.replaceAll('-', '‑')}`}
          </T>
        </Pressable>
        <IconButton
          name="more"
          label={`Edit countdown: ${c.title}`}
          onPress={() => open({ kind: 'edit', id: c.id })}
        />
      </View>
      {!missingLife && (
        <>
          <View style={[S.between, { flexWrap: 'wrap' }]}>
            <T size={30} weight="700" color={C.ink}>
              {progress.daysLeft.toLocaleString()}{' '}
              <T size={13} color={C.muted}>
                days left
              </T>
            </T>
            <T size={12} color={C.muted}>
              {progress.upcoming
                ? 'Not started'
                : progress.overdue
                  ? 'Deadline passed'
                  : progress.daysLeft === 0
                    ? 'Due today'
                    : 'In progress'}
            </T>
          </View>
          <Progress value={progress.fraction} height={4} />
          <T size={11} color={C.muted}>
            {Math.round(progress.fraction * 100)}% of time elapsed ·{' '}
            {progress.elapsed.toLocaleString()} completed dates
          </T>
          {achievement !== null && (
            <View style={{ gap: 6 }}>
              <T size={13} weight="600">
                {c.current.toLocaleString()} / {c.target.toLocaleString()} {c.unit}
              </T>
              <Progress value={achievement} height={6} />
              <T size={11} color={C.muted}>
                {Math.round(achievement * 100)}% of your target
                {c.source === 'goal' ? ' · synced with your goal' : ''}
              </T>
            </View>
          )}
          <Button
            small
            variant="ghost"
            style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
            icon="chart"
            onPress={() => open({ kind: 'chart', countdown: c })}
          >
            Explore timeline
          </Button>
        </>
      )}
    </Card>
  );
}

function PageCountdownEditor({ target, open }: { target: string; open: (pane: Pane) => void }) {
  const { state, update } = useLife();
  const { C, S } = useTheme();
  const name = countdownTargets(state).find((o) => o.target === target)?.label || 'This page';
  const move = (id: string, delta: number) => update((s) => moveCountdown(s, id, target, delta));
  const ordered = [
    ...pageCountdowns(state, target),
    ...(state.countdowns || []).filter((c) => !c.pins.some((p) => p.target === target)),
  ];
  return (
    <>
      <T color={C.muted}>
        {target === 'overview'
          ? 'Choose what shows on Today, then arrange your countdowns.'
          : `Add countdowns to ${name}. Choose where they appear and arrange their order.`}
      </T>
      {target === 'overview' && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="Show Hall of Guilt on Today"
          accessibilityState={{ checked: (state.guilt || defaultGuilt()).showOnToday }}
          onPress={() =>
            update((s) => ({
              ...s,
              guilt: {
                ...(s.guilt || defaultGuilt()),
                showOnToday: !(s.guilt || defaultGuilt()).showOnToday,
              },
            }))
          }
          style={[S.card, S.row, { gap: 12 }]}
        >
          <Icon name="flame" size={20} color={C.red} />
          <View style={{ flex: 1, gap: 4 }}>
            <T weight="600">Hall of Guilt</T>
            <T size={12} color={C.muted}>
              Show your weekly reality check on Today.
            </T>
          </View>
          <Icon
            name={(state.guilt || defaultGuilt()).showOnToday ? 'check-circle' : 'plus'}
            size={21}
            color={C.red}
          />
        </Pressable>
      )}
      <Button icon="plus" onPress={() => open({ kind: 'edit', target })}>
        Create a countdown
      </Button>
      {!(state.countdowns || []).length && (
        <T size={13} color={C.muted}>
          Create a life, goal or custom countdown. The same card can appear on several pages.
        </T>
      )}
      {ordered.map((c) => {
        const pin = c.pins.find((p) => p.target === target);
        const selected = pageCountdowns(state, target, pin?.position);
        const index = selected.findIndex((item) => item.id === c.id);
        return (
          <Card key={c.id} style={{ gap: 12 }}>
            <View style={S.between}>
              <T weight="600" style={{ flex: 1 }}>
                {c.title}
              </T>
              <IconButton
                name="edit"
                label={`Edit countdown: ${c.title}`}
                onPress={() => open({ kind: 'edit', id: c.id, target })}
              />
            </View>
            <View style={S.wrap}>
              {(['top', 'bottom', null] as const).map((position) => (
                <Chip
                  key={position || 'off'}
                  label={position === 'top' ? 'Top' : position === 'bottom' ? 'Bottom' : 'Hidden'}
                  selected={(pin?.position || null) === position}
                  onPress={() => update((s) => pinCountdown(s, c.id, target, position))}
                />
              ))}
            </View>
            {!!pin && (
              <View style={S.row}>
                {index > 0 && (
                  <IconButton
                    name="chevron-up"
                    label={`Move ${c.title} earlier`}
                    onPress={() => move(c.id, -1)}
                  />
                )}
                {index < selected.length - 1 && (
                  <IconButton
                    name="arrow-down"
                    label={`Move ${c.title} later`}
                    onPress={() => move(c.id, 1)}
                  />
                )}
              </View>
            )}
          </Card>
        );
      })}
    </>
  );
}

function CountdownEditor({
  countdown,
  target: location,
  goalId,
  onDone,
}: {
  countdown?: Countdown;
  target?: string;
  goalId?: string;
  onDone: () => void;
}) {
  const { state, update, notify } = useLife();
  const { C, S } = useTheme();
  const [draft, setDraft] = useState<Countdown>(() => {
    if (countdown) return { ...countdown, pins: [...countdown.pins] };
    const goal = state.goals.find((g) => g.id === goalId);
    return {
      ...blank(),
      title: goal?.title || '',
      source: goal ? 'goal' : 'custom',
      goalId,
      startDate: goal?.startDate || dayKey(),
      endDate: goal ? dayKey(goal.deadline) : dayKey(shiftedDay(30)),
      pins: location ? [{ target: location, position: 'top' }] : [],
    };
  });
  const [current, setCurrent] = useState(String(draft.current));
  const [target, setTarget] = useState(draft.target ? String(draft.target) : '');
  const [error, setError] = useState('');
  const [choosingPages, setChoosingPages] = useState(false);
  const [placementQuery, setPlacementQuery] = useState('');
  const set = <K extends keyof Countdown>(key: K, value: Countdown[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const resolved = resolveCountdown(draft, state);
  const save = () => {
    if (draft.source === 'life' && !state.profile.lifeHorizon)
      return setError("Set up your birthday in What's left first.");
    if (draft.source === 'goal' && !state.goals.some((g) => g.id === draft.goalId))
      return setError('Choose a goal to link.');
    // Life dates remain only in the profile; removing a birthday must remove it everywhere.
    const next =
      draft.source === 'life'
        ? {
            ...draft,
            startDate: dayKey(),
            endDate: dayKey(),
            current: 0,
            target: 0,
            unit: '',
            goalId: undefined,
          }
        : draft.source === 'goal'
          ? { ...resolved, startDate: draft.startDate }
          : { ...draft, current: Number(current), target: Number(target), goalId: undefined };
    const message = countdownError(next);
    if (message) return setError(message);
    update((s) => ({
      ...s,
      countdowns: countdown
        ? (s.countdowns || []).map((c) => (c.id === next.id ? next : c))
        : [...(s.countdowns || []), next],
    }));
    notify(countdown ? 'Countdown updated' : 'Countdown created');
    onDone();
  };
  return (
    <>
      <View style={S.wrap}>
        {(['custom', 'goal', 'life'] as const).map((source) => (
          <Chip
            key={source}
            label={
              source === 'custom'
                ? 'Custom milestone'
                : source === 'goal'
                  ? 'Linked goal'
                  : 'Life horizon'
            }
            selected={draft.source === source}
            onPress={() => {
              setDraft((d) => ({
                ...d,
                source,
                title: d.title || (source === 'life' ? "What's left" : ''),
              }));
              setError('');
            }}
          />
        ))}
      </View>
      <Field
        label="Countdown name"
        value={draft.title}
        maxLength={100}
        onChangeText={(v) => set('title', v)}
        placeholder="What are you working towards?"
      />
      {draft.source === 'goal' && (
        <View style={{ gap: 10 }}>
          <T weight="600">Link a goal</T>
          {!state.goals.length && (
            <T color={C.muted}>Create a goal in Goals first, or choose a custom milestone.</T>
          )}
          <View style={S.wrap}>
            {state.goals.map((g) => (
              <Chip
                key={g.id}
                label={g.title}
                selected={draft.goalId === g.id}
                onPress={() =>
                  setDraft((d) => ({
                    ...d,
                    goalId: g.id,
                    title: d.title || g.title,
                    startDate: g.startDate || d.startDate,
                    endDate: dayKey(g.deadline),
                  }))
                }
              />
            ))}
          </View>
          <T size={12} color={C.muted}>
            Progress and deadline stay synced with the linked goal.
          </T>
        </View>
      )}
      {draft.source === 'life' ? (
        <T color={C.muted}>
          {state.profile.lifeHorizon
            ? 'Uses your birthday and chosen lifespan from your profile. Changes there update this card everywhere.'
            : "Set up your birthday in What's left, then add a life countdown here."}
        </T>
      ) : (
        <>
          <Field
            label="Start date (YYYY-MM-DD)"
            value={draft.startDate}
            onChangeText={(v) => set('startDate', v)}
          />
          {draft.source === 'custom' ? (
            <Field
              label="Deadline (YYYY-MM-DD)"
              value={draft.endDate}
              onChangeText={(v) => set('endDate', v)}
            />
          ) : (
            <T size={13}>Deadline: {resolved.endDate}</T>
          )}
          {draft.source === 'custom' && (
            <>
              <SectionTitle
                title="Track progress"
                subtitle="Optional: leave the target empty for a countdown only."
              />
              <Field
                label="Current progress"
                value={current}
                onChangeText={setCurrent}
                keyboardType="decimal-pad"
              />
              <Field
                label="Progress target"
                value={target}
                onChangeText={setTarget}
                keyboardType="decimal-pad"
                placeholder="e.g. 100"
              />
              <Field
                label="Progress unit"
                value={draft.unit}
                onChangeText={(v) => set('unit', v)}
                placeholder="sessions, pages, kilometres…"
                maxLength={40}
              />
            </>
          )}
        </>
      )}
      <Button
        variant="secondary"
        icon="sliders"
        onPress={() => setChoosingPages((value) => !value)}
      >{`Choose pages · ${draft.pins.length} selected`}</Button>
      {choosingPages && (
        <>
          <SectionTitle
            title="Show on pages"
            subtitle="Reuse this card anywhere. Choose top or bottom."
          />
          <Field
            label="Find a page"
            value={placementQuery}
            onChangeText={setPlacementQuery}
            placeholder="Today, Gym, Cricket…"
          />
          {countdownTargets(state)
            .filter((item) => item.label.toLowerCase().includes(placementQuery.toLowerCase()))
            .map((item) => {
              const pin = draft.pins.find((p) => p.target === item.target);
              return (
                <View
                  key={item.target}
                  style={{ gap: 8, borderTopWidth: 1, borderColor: C.line, paddingTop: 12 }}
                >
                  <T size={14} weight="600">
                    {item.label}
                  </T>
                  <View style={S.wrap}>
                    {(['top', 'bottom', null] as const).map((position) => (
                      <Chip
                        key={position || 'off'}
                        label={
                          position === 'top' ? 'Top' : position === 'bottom' ? 'Bottom' : 'Hidden'
                        }
                        selected={(pin?.position || null) === position}
                        onPress={() =>
                          set('pins', [
                            ...draft.pins.filter((p) => p.target !== item.target),
                            ...(position ? [{ target: item.target, position }] : []),
                          ])
                        }
                      />
                    ))}
                  </View>
                </View>
              );
            })}
        </>
      )}
      {!!error && (
        <T color={C.red} size={13}>
          {error}
        </T>
      )}
      <Button icon="check" onPress={save}>
        Save countdown
      </Button>
      {!!countdown && (
        <ConfirmButton
          onConfirm={() => {
            update((s) => ({
              ...s,
              countdowns: (s.countdowns || []).filter((c) => c.id !== countdown.id),
            }));
            onDone();
          }}
        >
          Delete countdown everywhere
        </ConfirmButton>
      )}
    </>
  );
}

const YearDots = memo(function YearDots({
  year,
  countdown,
  today,
}: {
  year: number;
  countdown: Countdown;
  today: string;
}) {
  const { C } = useTheme();
  const days = countdownYear(year, countdown.startDate, countdown.endDate, today);
  const paths = { elapsed: '', today: '', ahead: '' };
  days.forEach((day, i) => {
    if (day.status === 'outside') return;
    const x = 4 + Math.floor(i / 7) * 6,
      y = 4 + (i % 7) * 9;
    paths[day.status as keyof typeof paths] +=
      `M${x - 1.8} ${y}a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0`;
  });
  const elapsed = days.filter((d) => d.status === 'elapsed').length;
  const count = days.filter((d) => d.status !== 'outside').length;
  return (
    <View
      accessible
      accessibilityLabel={`${year}: ${elapsed} of ${count} dates elapsed`}
      style={{ paddingHorizontal: 20, gap: 8 }}
    >
      <T size={15} weight="600">
        {year}{' '}
        <T size={11} color={C.muted}>
          · {elapsed}/{count} elapsed
        </T>
      </T>
      <Svg
        width="100%"
        height={68}
        viewBox="0 0 320 68"
        preserveAspectRatio="xMinYMid meet"
        aria-hidden={true}
      >
        <Path d={paths.elapsed} fill={C.red} />
        <Path d={paths.ahead} fill="none" stroke={C.subtle} strokeWidth={0.7} />
        <Path d={paths.today} fill={C.redSoft} stroke={C.red} strokeWidth={1.2} />
      </Svg>
    </View>
  );
});

function CountdownChart({ countdown }: { countdown: Countdown }) {
  const { C, S } = useTheme();
  const { today } = useLife();
  const { fontScale } = useWindowDimensions();
  const years = useMemo(
    () => countdownYears(countdown.startDate, countdown.endDate),
    [countdown.startDate, countdown.endDate],
  );
  const current = Math.max(0, Math.min(years.length - 1, Number(today.slice(0, 4)) - years[0]));
  const list = useRef<FlatList<number>>(null);
  const rowHeight = 104 + 24 * fontScale;
  const jump = useCallback(
    (index: number) => list.current?.scrollToIndex({ index, animated: false, viewPosition: 0 }),
    [],
  );
  const progress = countdownProgress(countdown.startDate, countdown.endDate, today);
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View style={{ padding: 20, gap: 10, borderBottomWidth: 1, borderColor: C.line }}>
        <T size={14} weight="600">
          {progress.daysLeft.toLocaleString()} days left · {Math.round(progress.fraction * 100)}%
          elapsed
        </T>
        {countdown.target > 0 && (
          <T size={12} color={C.muted}>
            Target: {countdown.current.toLocaleString()} / {countdown.target.toLocaleString()}{' '}
            {countdown.unit}
          </T>
        )}
        <View style={S.wrap}>
          <Chip label="Start" onPress={() => jump(0)} />
          <Chip label="Now" onPress={() => jump(current)} />
          <Chip label="Deadline" onPress={() => jump(years.length - 1)} />
        </View>
        <T size={11} color={C.muted}>
          Red: elapsed dates · outlined: today · hollow: ahead. Time elapsed is separate from goal
          progress.
        </T>
      </View>
      <FlatList
        ref={list}
        data={years}
        keyExtractor={String}
        initialScrollIndex={current}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
        getItemLayout={(_, index) => ({ length: rowHeight, offset: rowHeight * index, index })}
        renderItem={({ item }) => (
          <View style={{ height: rowHeight, paddingTop: 16 }}>
            <YearDots year={item} countdown={countdown} today={today} />
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}
