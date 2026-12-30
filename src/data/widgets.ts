import type { LifeState } from './types';
import { dayKey } from '../lib/format';
import { dayProgress } from './calendar';
import { countdownProgress, resolveCountdown } from './countdowns';
import { privateState } from './privacy';
export type WidgetCard = {
  eyebrow: string;
  value: string;
  detail: string;
  footer: string;
  path: string;
};
export function widgetCards(
  state: LifeState,
  enabled: boolean,
  locked: readonly string[],
  today = dayKey(),
): WidgetCard[] {
  // Launcher surfaces never include financial or wellbeing records, even when
  // those sections have no configured lock. Apply locks here as well as at sync.
  state = privateState(state, [...new Set([...locked, 'money', 'journal'])]);
  const footer = new Date(`${today}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const card = (eyebrow: string, path: string, value: string, detail: string): WidgetCard => ({
    eyebrow,
    path,
    value: enabled ? value : 'Doc.it',
    detail: enabled ? detail : 'Enable widgets in Settings',
    footer: enabled ? `Updated ${footer}` : 'Do it. Document it.',
  });
  const progress = dayProgress(state, today, today);
  const focus = state.entries.filter(
    (e) => e.kind === 'activity' && e.space === 'work' && dayKey(e.at) === today,
  );
  const milestones = [
    ...state.countdowns
      .filter((c) => c.source !== 'life')
      .map((c) => resolveCountdown(c, state))
      .filter((c) => c.target === 0 || c.current < c.target)
      .map((c) => ({ title: c.title, end: c.endDate })),
    ...state.goals
      .filter((g) => g.current < g.target)
      .map((g) => ({ title: g.title, end: dayKey(g.deadline) })),
  ]
    .filter((c) => c.end >= today)
    .sort((a, b) => a.end.localeCompare(b.end));
  const next = milestones[0];
  const daysLeft = next ? countdownProgress(today, next.end, today).daysLeft : 0;
  const calendarPrivate = locked.includes('habits') || locked.includes('calendar');
  return [
    card(
      'TODAY',
      '/calendar',
      calendarPrivate ? 'Private' : `${progress.done} / ${progress.total}`,
      calendarPrivate
        ? 'Open Doc.it to unlock'
        : progress.total
          ? 'Daily intentions complete'
          : 'Make room for one small thing',
    ),
    card(
      'FOCUS',
      '/focus',
      locked.includes('focus')
        ? 'Private'
        : `${Math.round(focus.reduce((sum, e) => sum + (e.duration || 0), 0) / 60)} min`,
      locked.includes('focus')
        ? 'Open Doc.it to unlock'
        : `${focus.length} saved ${focus.length === 1 ? 'session' : 'sessions'} today`,
    ),
    card(
      'NEXT MILESTONE',
      '/days-left',
      locked.includes('days-left') || locked.includes('goals')
        ? 'Private'
        : next
          ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`
          : 'One day.',
      locked.includes('days-left') || locked.includes('goals')
        ? 'Open Doc.it to unlock'
        : next?.title || 'Choose something to look forward to',
    ),
  ];
}
