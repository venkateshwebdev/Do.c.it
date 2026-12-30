import type { GuiltRival, GuiltSettings, LifeState } from './types';
import { dayKey } from '../lib/format';
import { dayProgress, offsetDay, validDayKey } from './calendar';
import { trackerIcon } from './navigation';

export const defaultGuilt = (): GuiltSettings => ({
  tone: 'brutal',
  showOnToday: true,
  metric: 'workouts',
  rivals: [],
});
export const validGuiltMetric = (id: unknown): id is string =>
  typeof id === 'string' &&
  (['workouts', 'focus', 'movement', 'consistency'].includes(id) || /^tracker:.{1,199}$/.test(id));
export function guiltMetrics(state: Pick<LifeState, 'trackers'>) {
  return [
    {
      id: 'workouts',
      name: 'Gym sessions',
      unit: 'sessions',
      icon: 'dumbbell',
      action: 'Start a workout',
      path: '/fitness?command=workout',
      rule: 'Finished workouts, counted once. An active workout does not count.',
    },
    {
      id: 'focus',
      name: 'Focus time',
      unit: 'min',
      icon: 'target',
      action: 'Start focusing',
      path: '/focus',
      rule: 'Logged activity time in Work or Learning, in whole minutes. Running timers do not count yet.',
    },
    {
      id: 'movement',
      name: 'Active days',
      unit: 'days',
      icon: 'running',
      action: 'Find an activity',
      path: '/activities',
      rule: 'Distinct days with a fitness activity, sport log, or finished workout. Several sessions on one day still count as one day.',
    },
    {
      id: 'consistency',
      name: 'Complete dots',
      unit: 'days',
      icon: 'calendar',
      action: 'Open today’s checklist',
      path: '/calendar?command=today',
      rule: 'Days with every planned habit and daily goal complete. An empty checklist does not count.',
    },
    ...state.trackers.map((t) => ({
      id: `tracker:${t.id}`,
      name: t.name,
      unit: 'sessions',
      icon: trackerIcon(t),
      action: `Log ${t.name}`,
      path: `/tracker/${encodeURIComponent(t.id)}?command=log`,
      rule: `Saved entries in ${t.name}. Every entry counts as one session.`,
    })),
  ];
}
export function guiltWindow(end: string) {
  return {
    start: offsetDay(end, -6),
    end,
    previousStart: offsetDay(end, -13),
    previousEnd: offsetDay(end, -7),
  };
}
// One pass over records, independent of the number of custom activities.
// Day keys use the device's local calendar, including DST and year boundaries.
export function guiltStats(state: LifeState, end: string, today = dayKey()) {
  const window = guiltWindow(end);
  const metrics = guiltMetrics(state);
  const days = Array.from({ length: 14 }, (_, i) => offsetDay(window.previousStart, i));
  const ledger = new Map(
    days.map((date) => [date, Object.fromEntries(metrics.map((m) => [m.id, 0]))]),
  );
  const workoutIds = new Set(state.workouts.map((w) => w.id));
  const countedLegacyWorkouts = new Set<string>();
  const inRange = (at: string) => {
    const date = dayKey(at);
    return date <= today ? ledger.get(date) : undefined;
  };
  for (const entry of state.entries) {
    const row = inRange(entry.at);
    if (!row) continue;
    if (entry.kind === 'activity' && ['work', 'learning'].includes(entry.space))
      row.focus += entry.duration || 0;
    if (entry.trackerId && `tracker:${entry.trackerId}` in row)
      row[`tracker:${entry.trackerId}`] += 1;
    if (entry.space === 'fitness' && ['activity', 'custom'].includes(entry.kind)) row.movement = 1;
    if (entry.kind === 'workout') {
      const linked = typeof entry.values?.workoutId === 'string' ? entry.values.workoutId : '';
      // The gym writes both a workout and a timeline entry. Never count it twice.
      if (!workoutIds.has(linked) && !countedLegacyWorkouts.has(linked || entry.id)) {
        row.workouts += 1;
        row.movement = 1;
        countedLegacyWorkouts.add(linked || entry.id);
      }
    }
  }
  for (const workout of state.workouts) {
    const row = inRange(workout.at);
    if (
      row &&
      workout.endedAt &&
      dayKey(workout.endedAt) <= today &&
      workout.sets.some((s) => s.done)
    ) {
      row.workouts += 1;
      row.movement = 1;
    }
  }
  for (const date of days)
    ledger.get(date)!.consistency = dayProgress(state, date, today).status === 'complete' ? 1 : 0;
  return {
    window,
    metrics: metrics.map((metric) => {
      const raw = days.map((date) => ledger.get(date)![metric.id]);
      const convert = (n: number) => (metric.id === 'focus' ? Math.floor(n / 60) : n);
      return {
        ...metric,
        current: convert(raw.slice(7).reduce((a, b) => a + b, 0)),
        previous: convert(raw.slice(0, 7).reduce((a, b) => a + b, 0)),
        days: days.slice(7).map((date, i) => ({ date, value: convert(raw[i + 7]) })),
      };
    }),
  };
}
export type GuiltStats = ReturnType<typeof guiltStats>;
export type GuiltMetricStats = GuiltStats['metrics'][number];
export function rivalError(rival: GuiltRival) {
  if (!rival.id || rival.id === 'self' || rival.id.length >= 200)
    return 'This result needs a valid ID.';
  if (!rival.name.trim() || rival.name.trim().length > 40)
    return 'Add a rival name, up to 40 characters.';
  if (rival.name.trim().toLowerCase() === 'you')
    return 'Use their name so it stays distinct from your own row.';
  if (!validGuiltMetric(rival.metric)) return 'Choose an activity to compare.';
  if (
    !validDayKey(rival.startDate) ||
    !validDayKey(rival.endDate) ||
    rival.startDate !== offsetDay(rival.endDate, -6)
  )
    return 'Choose a valid seven-day window.';
  const max = ['movement', 'consistency'].includes(rival.metric)
    ? 7
    : rival.metric === 'focus'
      ? 10080
      : 10000;
  if (!Number.isInteger(rival.value) || rival.value < 0 || rival.value > max)
    return `Enter a whole number between 0 and ${max.toLocaleString()}.`;
  return '';
}
const rivalKey = (r: GuiltRival) => `${r.name.trim().toLocaleLowerCase()}|${r.metric}|${r.endDate}`;
export function validGuilt(value: unknown): value is GuiltSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const g = value as GuiltSettings;
  return (
    ['off', 'dry', 'brutal'].includes(g.tone) &&
    typeof g.showOnToday === 'boolean' &&
    validGuiltMetric(g.metric) &&
    Array.isArray(g.rivals) &&
    g.rivals.length <= 200 &&
    g.rivals.every(
      (r) =>
        r &&
        typeof r.id === 'string' &&
        r.id.length > 0 &&
        r.id.length < 200 &&
        typeof r.name === 'string' &&
        typeof r.value === 'number' &&
        !rivalError(r),
    ) &&
    new Set(g.rivals.map((r) => r.id)).size === g.rivals.length &&
    new Set(g.rivals.map(rivalKey)).size === g.rivals.length
  );
}
export function saveRival(state: LifeState, rival: GuiltRival): LifeState {
  const error = rivalError(rival);
  if (error) throw new Error(error);
  const guilt = state.guilt || defaultGuilt();
  const existing = guilt.rivals.find((r) => r.id === rival.id || rivalKey(r) === rivalKey(rival));
  if (!existing && guilt.rivals.length >= 200)
    throw new Error('You have 200 saved results. Remove an older result to add another.');
  const next = { ...rival, name: rival.name.trim(), id: existing?.id || rival.id };
  return {
    ...state,
    guilt: {
      ...guilt,
      rivals: [
        ...guilt.rivals.filter(
          (r) => r.id !== next.id && r.id !== rival.id && rivalKey(r) !== rivalKey(next),
        ),
        next,
      ],
    },
  };
}
export type GuiltBoardRow = {
  id: string;
  name: string;
  value: number;
  source: 'self' | 'manual';
  rank: number;
};
// BACKEND: replace this local rival source with an authenticated, opt-in leaderboard
// endpoint. Return metric + unit + exact date window + source + updatedAt. Rank on
// the server, paginate, and never present manual results as verified community data.
// Keep raw journals, money, health notes, and private logs out of public profiles.
export function guiltBoard(
  state: LifeState,
  stats: GuiltStats,
  metric: GuiltMetricStats,
): GuiltBoardRow[] {
  const rivals = (state.guilt || defaultGuilt()).rivals.filter(
    (r) =>
      r.metric === metric.id &&
      r.startDate === stats.window.start &&
      r.endDate === stats.window.end,
  );
  const rows: Omit<GuiltBoardRow, 'rank'>[] = [
    { id: 'self', name: 'You', value: metric.current, source: 'self' },
    ...rivals.map((r) => ({ id: r.id, name: r.name, value: r.value, source: 'manual' as const })),
  ];
  rows.sort(
    (a, b) =>
      b.value - a.value ||
      (a.id === 'self' ? -1 : b.id === 'self' ? 1 : a.name.localeCompare(b.name)),
  );
  return rows.map((row) => ({ ...row, rank: rows.findIndex((r) => r.value === row.value) + 1 }));
}
export function guiltRoast(
  metric: GuiltMetricStats,
  board: GuiltBoardRow[],
  tone: GuiltSettings['tone'],
) {
  const rival = board.find((r) => r.source === 'manual');
  const behind = rival && rival.value > metric.current;
  const evidence = rival
    ? `You: ${metric.current.toLocaleString()} ${metric.unit} · ${rival.name}: ${rival.value.toLocaleString()} ${metric.unit}`
    : `Logged: ${metric.current.toLocaleString()} ${metric.unit} · Previous 7 days: ${metric.previous.toLocaleString()} ${metric.unit}`;
  if (tone === 'off') return { title: 'The numbers are in.', body: evidence, evidence };
  const brutal = tone === 'brutal';
  if (behind)
    return {
      title:
        metric.current === 0
          ? 'Currently majoring in “eventually.”'
          : 'Your rival brought receipts.',
      body: brutal
        ? metric.current === 0
          ? 'Zero logged. That “I’ll start tomorrow” franchise is doing fucking numbers.'
          : 'You brought a smaller number and a suspicious amount of confidence. Close the fucking gap, one logged action at a time.'
        : 'The gap is visible from space. Your next log would be a useful plot twist.',
      evidence,
    };
  if (rival && rival.value === metric.current && metric.current > 0)
    return {
      title: 'A tie. How diplomatically boring.',
      body: brutal
        ? 'Same number. Same spot. A fucking photocopy of a rivalry.'
        : 'You have achieved competitive symmetry. Riveting.',
      evidence,
    };
  if (rival && metric.current > rival.value)
    return {
      title: 'Look who finally brought receipts.',
      body: brutal
        ? 'You’re ahead on this board. Enjoy the smug little victory, you productive bastard.'
        : 'Leading the board. Try to act like you have been here before.',
      evidence,
    };
  if (metric.current === 0)
    return {
      title: 'All ambition. No receipts.',
      body: brutal
        ? 'This log is so empty it has a fucking echo. Give it something to work with.'
        : 'A blank log is a bold way to enter a competition.',
      evidence,
    };
  if (metric.current < metric.previous)
    return {
      title: 'Your past self wants a word.',
      body: brutal
        ? 'Even the previous version of you logged more. That’s an awkward fucking performance review.'
        : 'Last week left a benchmark. This week left it on read.',
      evidence,
    };
  if (metric.current > metric.previous)
    return {
      title: 'Annoyingly good progress.',
      body: brutal
        ? 'You beat your previous seven days. Hard to roast someone who actually did the damn thing.'
        : 'The receipts improved. The roast department is disappointed.',
      evidence,
    };
  return {
    title: 'Consistency or a copy-paste job?',
    body: brutal
      ? 'Same total as the previous seven days. At least your bullshit is reproducible.'
      : 'Same number, new week. The sequel has a familiar plot.',
    evidence,
  };
}
