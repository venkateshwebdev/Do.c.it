import type { Entry, LifeState } from './types';
import { calendarDate, dayProgress, offsetDay } from './calendar';
import { workoutVolume } from './fitness';
import { dayKey } from '../lib/format';
export type RecapRange = 'Week' | 'Month' | 'Year';
export type RecapSection =
  'all' | 'gym' | 'focus' | 'habits' | 'gaming' | 'activities' | 'calendar' | `tracker:${string}`;
export const RECAP_SECTIONS: { value: RecapSection; label: string; lock?: string }[] = [
  { value: 'all', label: 'Whole life' },
  { value: 'gym', label: 'Gym', lock: 'fitness' },
  { value: 'focus', label: 'Focus', lock: 'focus' },
  { value: 'habits', label: 'Habits', lock: 'habits' },
  { value: 'activities', label: 'Activities', lock: 'fitness' },
  { value: 'gaming', label: 'Games', lock: 'gaming' },
  { value: 'calendar', label: 'Calendar', lock: 'calendar' },
];
export function recapSections(state: LifeState) {
  return [
    ...RECAP_SECTIONS,
    ...state.trackers.map((t) => ({
      value: `tracker:${t.id}` as RecapSection,
      label: t.name,
      lock: `tracker:${t.id}`,
    })),
  ];
}
export type ShareCard = {
  eyebrow: string;
  headline: string[];
  hero: string;
  unit: string;
  metrics: { value: string; label: string }[];
  bars: number[];
  period: string;
  caption: string;
  empty: boolean;
  section?: RecapSection;
  sectionLabel?: string;
  days?: { date: string; active: boolean }[];
};
export function shareableEntries(state: LifeState, now = Date.now()): Entry[] {
  const workouts = new Map(state.workouts.map((w) => [w.id, w]));
  return state.entries
    .filter((e) => {
      const linked =
        e.kind === 'workout' ? workouts.get(String(e.values?.workoutId || '')) : undefined;
      return (
        !linked ||
        (!!linked.endedAt &&
          new Date(linked.endedAt).getTime() <= now &&
          linked.sets.some((set) => set.done))
      );
    })
    .filter(
      (e) =>
        ['activity', 'workout', 'game', 'custom'].includes(e.kind) &&
        !['money', 'health'].includes(e.space) &&
        new Date(e.at).getTime() <= now,
    )
    .sort((a, b) => b.at.localeCompare(a.at));
}
export function sectionEntries(state: LifeState, section: RecapSection, now = Date.now()) {
  return shareableEntries(state, now).filter((e) => {
    if (section.startsWith('tracker:')) return e.trackerId === section.slice(8);
    switch (section) {
      case 'gym':
        return e.kind === 'workout';
      case 'focus':
        return ['work', 'learning'].includes(e.space);
      case 'gaming':
        return e.kind === 'game' || e.space === 'gaming';
      case 'activities':
        return (
          e.space === 'fitness' ||
          state.trackers.some((t) => t.id === e.trackerId && t.category === 'activity')
        );
      case 'habits':
      case 'calendar':
        return false;
      default:
        return true;
    }
  });
}
export function recapYears(state: LifeState, now = Date.now()) {
  const current = new Date(now).getFullYear();
  const dates = [
    ...shareableEntries(state, now).map((e) => e.at),
    ...state.workouts
      .filter((w) => w.endedAt && new Date(w.endedAt).getTime() <= now)
      .map((w) => w.at),
    ...state.habits.flatMap((h) => h.completions),
    ...state.calendarDays.map((d) => d.date),
  ];
  return [
    ...new Set([
      current,
      ...dates.map((d) => Number(dayKey(d).slice(0, 4))).filter((y) => y >= 1900 && y <= current),
    ]),
  ].sort((a, b) => b - a);
}
const hours = (seconds: number) =>
  seconds >= 3600
    ? `${(seconds / 3600).toFixed(1).replace(/\.0$/, '')}h`
    : `${Math.round(seconds / 60)}m`;
const short = (day: string) =>
  calendarDate(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const compact = (value: number) =>
  value >= 1000000
    ? `${(value / 1000000).toFixed(1)}m`
    : value >= 10000
      ? `${(value / 1000).toFixed(1)}k`
      : Math.round(value).toLocaleString('en-US');
function bestRun(days: string[], active: Set<string>) {
  let run = 0,
    best = 0;
  for (const day of days) {
    run = active.has(day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
export function recapCard(
  state: LifeState,
  range: RecapRange,
  now = Date.now(),
  options: { section?: RecapSection; year?: number } = {},
): ShareCard {
  const section = options.section || 'all';
  const today = dayKey(new Date(now));
  const currentYear = Number(today.slice(0, 4));
  const year =
    Number.isInteger(options.year) && options.year! >= 1900 && options.year! <= currentYear
      ? options.year!
      : currentYear;
  const end = range === 'Year' && year < currentYear ? `${year}-12-31` : today;
  const start = range === 'Year' ? `${year}-01-01` : offsetDay(end, range === 'Week' ? -6 : -29);
  const within = (date: string) => dayKey(date) >= start && dayKey(date) <= end;
  const entries = sectionEntries(state, section, now).filter((e) => within(e.at));
  const includesGym = ['all', 'gym', 'activities'].includes(section);
  const completed = includesGym
    ? state.workouts.filter(
        (w) =>
          w.endedAt &&
          new Date(w.endedAt).getTime() <= now &&
          within(w.at) &&
          w.sets.some((s) => s.done),
      )
    : [];
  const workoutIds = new Set(state.workouts.map((w) => w.id));
  const legacy = new Map(
    entries
      .filter((e) => e.kind === 'workout' && !workoutIds.has(String(e.values?.workoutId || '')))
      .map((e) => [String(e.values?.workoutId || e.id), e]),
  );
  const habits = ['all', 'habits', 'calendar'].includes(section)
    ? state.habits.flatMap((h) => [...new Set(h.completions)].filter((d) => d >= start && d <= end))
    : [];
  const days: string[] = [];
  for (let day = start; day <= end; day = offsetDay(day, 1)) days.push(day);
  const calendar =
    section === 'calendar'
      ? days.map((date) => ({ date, ...dayProgress(state, date, today) }))
      : [];
  const active = new Set(
    section === 'calendar'
      ? calendar.filter((d) => d.status === 'complete').map((d) => d.date)
      : [...entries.map((e) => dayKey(e.at)), ...completed.map((w) => dayKey(w.at)), ...habits],
  );
  const focus = entries
    .filter((e) => ['work', 'learning'].includes(e.space))
    .reduce((n, e) => n + (e.duration || 0), 0);
  const sessionCount =
    entries.filter((e) => e.kind !== 'workout').length + completed.length + legacy.size;
  const trainingTime = completed.reduce(
    (n, w) => n + Math.max(0, (new Date(w.endedAt!).getTime() - new Date(w.at).getTime()) / 1000),
    0,
  );
  const loggedTime =
    entries.filter((e) => e.kind !== 'workout').reduce((n, e) => n + (e.duration || 0), 0) +
    [...legacy.values()].reduce((n, e) => n + (e.duration || 0), 0) +
    trainingTime;
  const best = bestRun(days, active);
  let headline = ['YOU MADE', 'THE TIME.'],
    hero = String(active.size),
    unit = 'DAYS WITH INTENTION',
    caption = 'Small things. A life in motion.';
  let metrics = [
    { value: hours(focus), label: 'FOCUS' },
    { value: String(completed.length + legacy.size), label: 'WORKOUTS' },
    { value: String(habits.length), label: 'HABIT CHECK-INS' },
  ];
  if (section === 'all' && range === 'Year' && year < currentYear && active.size === days.length)
    headline = ['ALL YEAR.', 'LOCKED IN.'];
  if (section === 'gym') {
    headline = ['BUILT.', 'NOT WISHED.'];
    hero = String(completed.length + legacy.size);
    unit = 'WORKOUTS IN THE BOOKS';
    caption = 'One more rep. A different version of you.';
    metrics = [
      {
        value: compact(completed.reduce((n, w) => n + w.sets.filter((s) => s.done).length, 0)),
        label: 'SETS COMPLETE',
      },
      { value: compact(completed.reduce((n, w) => n + workoutVolume(w), 0)), label: 'KG LIFTED' },
      { value: hours(loggedTime), label: 'TRAINING TIME' },
    ];
  } else if (section === 'focus') {
    headline = ['LESS NOISE.', 'MORE DONE.'];
    hero = hours(focus);
    unit = 'OF FOCUSED TIME';
    caption = 'Attention is a choice. You kept choosing.';
    metrics = [
      { value: String(entries.length), label: 'SESSIONS' },
      { value: String(active.size), label: 'FOCUS DAYS' },
      { value: `${best}d`, label: 'BEST RUN' },
    ];
  } else if (section === 'habits') {
    headline = ['SMALL THINGS.', 'EVERY DAY.'];
    hero = compact(habits.length);
    unit = 'HABIT CHECK-INS';
    caption = 'Consistency looks good on you.';
    metrics = [
      { value: String(active.size), label: 'DAYS SHOWED UP' },
      { value: `${best}d`, label: 'BEST RUN' },
      {
        value: String(
          state.habits.filter((h) => h.completions.some((d) => d >= start && d <= end)).length,
        ),
        label: 'HABITS PRACTISED',
      },
    ];
  } else if (section === 'gaming') {
    const ranked = entries.filter((e) => ['Win', 'Loss', 'Draw'].includes(e.category || ''));
    headline = ['GOOD GAMES.', 'GREAT TIMES.'];
    hero = String(entries.length);
    unit = 'SESSIONS PLAYED';
    caption = 'Made time for the fun of it.';
    metrics = [
      { value: hours(loggedTime), label: 'PLAYTIME' },
      { value: String(entries.filter((e) => e.category === 'Win').length), label: 'WINS' },
      {
        value: ranked.length
          ? `${Math.round((entries.filter((e) => e.category === 'Win').length / ranked.length) * 100)}%`
          : '—',
        label: 'WIN RATE',
      },
    ];
  } else if (section === 'calendar') {
    const planned = calendar.filter((d) => d.total > 0).length;
    headline = ['DAY BY DAY.', 'DOT BY DOT.'];
    hero = String(active.size);
    unit = 'DAYS FULLY COMPLETE';
    caption = 'You put the days on your side.';
    metrics = [
      { value: String(planned), label: 'DAYS WITH PLANS' },
      {
        value: planned ? `${Math.round((active.size / planned) * 100)}%` : '—',
        label: 'COMPLETION',
      },
      { value: `${best}d`, label: 'BEST RUN' },
    ];
  } else if (section === 'activities' || section.startsWith('tracker:')) {
    headline = ['MADE TO MOVE.', 'KEPT MOVING.'];
    hero = String(sessionCount);
    unit = 'SESSIONS DOCUMENTED';
    caption = 'Your pace. Your kind of progress.';
    if (
      section.startsWith('tracker:') &&
      state.trackers.find((t) => t.id === section.slice(8))?.category !== 'activity'
    ) {
      headline = ['YOUR THING.', 'ON REPEAT.'];
      unit = 'MOMENTS DOCUMENTED';
    }
    metrics = [
      { value: hours(loggedTime), label: 'TIME LOGGED' },
      { value: String(active.size), label: 'ACTIVE DAYS' },
      { value: `${best}d`, label: 'BEST RUN' },
    ];
  }
  const bucketCount = range === 'Week' ? 7 : range === 'Month' ? 15 : 12;
  const bars = Array.from(
    { length: bucketCount },
    (_, index) =>
      days.filter(
        (d, i) =>
          (range === 'Year'
            ? Number(d.slice(5, 7)) - 1 === index
            : Math.min(bucketCount - 1, Math.floor((i * bucketCount) / days.length)) === index) &&
          active.has(d),
      ).length,
  );
  return {
    eyebrow: `${range.toUpperCase()} IN REVIEW`,
    headline,
    hero,
    unit,
    metrics,
    bars,
    period: `${short(start)} — ${short(end)}, ${end.slice(0, 4)}`,
    caption,
    empty: active.size === 0,
    section,
    sectionLabel: recapSections(state).find((s) => s.value === section)?.label || 'Your story',
    days: days.map((date) => ({ date, active: active.has(date) })),
  };
}
export function momentCard(entry: Entry, state: LifeState): ShareCard {
  const section: RecapSection = entry.trackerId
    ? `tracker:${entry.trackerId}`
    : entry.kind === 'workout'
      ? 'gym'
      : ['work', 'learning'].includes(entry.space)
        ? 'focus'
        : entry.kind === 'game'
          ? 'gaming'
          : entry.space === 'fitness'
            ? 'activities'
            : 'all';
  const workout =
    entry.kind === 'workout'
      ? state.workouts.find((w) => w.id === entry.values?.workoutId)
      : undefined;
  const tracker = state.trackers.find((t) => t.id === entry.trackerId);
  const metrics = workout
    ? [
        { value: String(workout.sets.filter((s) => s.done).length), label: 'SETS COMPLETE' },
        {
          value: String(new Set(workout.sets.filter((s) => s.done).map((s) => s.exerciseId)).size),
          label: 'EXERCISES',
        },
        { value: compact(workoutVolume(workout)), label: 'KG LIFTED' },
      ]
    : Object.entries(entry.values || {})
        .filter(([key, value]) => typeof value === 'number' && key !== 'workoutId')
        .slice(0, 2)
        .map(([key, value]) => ({
          value: `${value}${tracker?.fields.find((f) => f.id === key)?.unit ? ` ${tracker.fields.find((f) => f.id === key)!.unit}` : ''}`,
          label: tracker?.fields.find((f) => f.id === key)?.name || key,
        }));
  const title = entry.title.trim().slice(0, 64);
  const words = title.split(/\s+/);
  const lines = [''];
  for (const word of words) {
    const i = lines.length - 1;
    if (`${lines[i]} ${word}`.trim().length > 19 && i === 0) lines.push(word);
    else lines[i] = `${lines[i]} ${word}`.trim();
  }
  return {
    eyebrow: 'ONE MOMENT. ALL YOURS.',
    headline: lines.map((line) => line.toUpperCase().slice(0, 32)),
    hero: entry.duration ? hours(entry.duration) : '1',
    unit: entry.duration ? 'TIME WELL SPENT' : 'MOMENT DOCUMENTED',
    metrics,
    bars: [],
    period: new Date(entry.at).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    caption: 'Showed up. Put it on record.',
    empty: false,
    section,
    sectionLabel: recapSections(state).find((s) => s.value === section)?.label,
  };
}
