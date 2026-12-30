import type { LifeState, TabPin, Tracker } from './types';

export const SECTIONS = [
  { target: 'recap', label: 'Your story', path: '/recap', icon: 'sparkles' },
  { target: 'notifications', label: 'Reminders', path: '/notifications', icon: 'bell' },
  { target: 'widgets', label: 'Home-screen widgets', path: '/widgets', icon: 'grid' },
  { target: 'overview', label: 'Today', path: '/', icon: 'home' },
  { target: 'activities', label: 'Activities', path: '/activities', icon: 'running' },
  { target: 'calendar', label: 'Dot calendar', path: '/calendar', icon: 'calendar' },
  { target: 'days-left', label: "What's left", path: '/days-left', icon: 'clock' },
  { target: 'timeline', label: 'Timeline', path: '/timeline', icon: 'clock' },
  { target: 'habits', label: 'Habits', path: '/habits', icon: 'check-circle' },
  { target: 'goals', label: 'Goals', path: '/goals', icon: 'target' },
  { target: 'guilt', label: 'Hall of Guilt', path: '/guilt', icon: 'flame' },
  { target: 'insights', label: 'Insights', path: '/insights', icon: 'chart' },
  { target: 'fitness', label: 'Gym', path: '/fitness', icon: 'dumbbell' },
  { target: 'money', label: 'Money', path: '/money', icon: 'wallet' },
  { target: 'focus', label: 'Focus', path: '/focus', icon: 'briefcase' },
  { target: 'journal', label: 'Journal', path: '/journal', icon: 'book' },
  { target: 'gaming', label: 'Games', path: '/gaming', icon: 'game' },
  { target: 'trackers', label: 'Trackers', path: '/trackers', icon: 'layers' },
  { target: 'assistant', label: 'Copilot', path: '/assistant', icon: 'sparkles' },
  { target: 'settings', label: 'Settings', path: '/settings', icon: 'settings' },
];
export const CUSTOM_TAB_COUNT = 3;
export const defaultTabs = (): TabPin[] =>
  ['overview', 'activities', 'money'].map((target) => ({ target }));

export function trackerIcon(tracker: Pick<Tracker, 'icon' | 'templateId'>) {
  const sports: Record<string, string> = {
    swimming: 'swimming',
    badminton: 'badminton',
    cricket: 'cricket',
  };
  // Upgrade old generic sport glyphs visually without changing tracker data.
  return tracker.templateId && ['activity', 'waves'].includes(tracker.icon)
    ? sports[tracker.templateId] || tracker.icon
    : tracker.icon;
}
export function tabOptions(trackers: Tracker[]) {
  return [
    ...SECTIONS,
    ...trackers.map((t) => ({
      target: `tracker:${t.id}`,
      label: t.name,
      path: `/tracker/${encodeURIComponent(t.id)}`,
      icon: trackerIcon(t),
    })),
  ];
}
export function describePin(pin: TabPin, trackers: Tracker[]) {
  const option = tabOptions(trackers).find((o) => o.target === pin.target);
  return option ? { ...option, label: pin.label?.trim() || option.label } : undefined;
}
// Always render five native positions: two favorites, Log, one favorite, More.
// Legacy backups may contain 1–4 pins; normalize the visible slots without
// removing any records. Every section remains reachable through More.
export function visibleTabs(tabs: TabPin[], trackers: Tracker[]): TabPin[] {
  const result: TabPin[] = [];
  for (const pin of [...tabs, ...defaultTabs(), ...SECTIONS.map(({ target }) => ({ target }))]) {
    if (describePin(pin, trackers) && !result.some((p) => p.target === pin.target))
      result.push({ ...pin });
    if (result.length === CUSTOM_TAB_COUNT) break;
  }
  return result;
}
export function tabBarItems(tabs: TabPin[], trackers: Tracker[]) {
  const pins = visibleTabs(tabs, trackers).map((pin) => describePin(pin, trackers)!);
  return [
    pins[0],
    pins[1],
    { target: 'log', label: 'Log', icon: 'log', path: '' },
    pins[2],
    { target: 'more', label: 'More', icon: 'more', path: '/more' },
  ];
}
export function replacePin(tabs: TabPin[], slot: number, target: string): TabPin[] {
  if (slot < 0 || slot >= tabs.length) return tabs;
  const next = tabs.map((pin) => ({ ...pin }));
  const existing = next.findIndex((pin) => pin.target === target);
  if (existing >= 0) [next[slot], next[existing]] = [next[existing], next[slot]];
  else next[slot] = { target };
  return next;
}
export function validTabs(tabs: unknown, trackers: Tracker[]): tabs is TabPin[] {
  const targets = new Set(tabOptions(trackers).map((o) => o.target));
  return (
    Array.isArray(tabs) &&
    tabs.length >= 1 &&
    tabs.length <= 4 &&
    tabs.every(
      (p) =>
        p &&
        typeof p === 'object' &&
        targets.has(p.target) &&
        (p.label === undefined ||
          (typeof p.label === 'string' && p.label.trim().length > 0 && p.label.length <= 16)),
    ) &&
    new Set(tabs.map((p) => p.target)).size === tabs.length
  );
}
export function movePin(tabs: TabPin[], index: number, delta: number) {
  const next = [...tabs];
  const to = index + delta;
  if (index < 0 || index >= next.length || to < 0 || to >= next.length) return next;
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}
export function nativePath(state: LifeState, path: string) {
  const [base, ...query] = path.split('?');
  if (base === '/more') return '/(tabs)/more';
  const index = visibleTabs(state.navigation.tabs, state.trackers).findIndex(
    (p) => describePin(p, state.trackers)?.path === base,
  );
  const suffix = query.length ? `?${query.join('?')}` : '';
  if (index >= 0) return `/(tabs)/tab-${index + 1}${suffix}`;
  return base === '/' ? `/overview${suffix}` : path;
}
export function removeTracker(state: LifeState, id: string): LifeState {
  // Keep the number of native slots stable when deleting from an open tab.
  // A replacement section avoids a navigator remount while it is visible.
  const replacement = SECTIONS.find(
    (section) => !state.navigation.tabs.some((p) => p.target === section.target),
  )!;
  const tabs = state.navigation.tabs.map((p) =>
    p.target === `tracker:${id}` ? { target: replacement.target } : p,
  );
  return {
    ...state,
    trackers: state.trackers.filter((t) => t.id !== id),
    countdowns: (state.countdowns || []).map((c) => ({
      ...c,
      pins: c.pins.filter((p) => p.target !== `tracker:${id}`),
    })),
    navigation: { tabs },
  };
}
