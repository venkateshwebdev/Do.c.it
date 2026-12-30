import { TRACKER_TEMPLATES } from './catalog';
import { tabOptions, trackerIcon } from './navigation';
import type { EntryKind, LifeState } from './types';
import { entryIcon } from '../lib/format';

export type Command = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  group: 'Pages' | 'Actions' | 'Records';
  keywords?: string;
  destination: { path: string; command?: string; item?: string } | { log: EntryKind };
};

const aliases: Record<string, string> = {
  recap: 'wrapped recap share instagram story summary year week month',
  notifications: 'notifications local reminders alerts deadlines',
  widgets: 'home screen widget today focus milestone',
  overview: 'home dashboard today',
  activities: 'sports swimming swim badminton cricket running movement',
  calendar: 'dots daily goals checklist consistency streak year month',
  'days-left':
    "what's left whats left days left time left life countdown lifespan birthday seconds minutes hours remaining",
  timeline: 'history moments logs records entries',
  habits: 'routines daily streaks',
  goals: 'targets intentions milestones progress',
  guilt: 'hall of guilt roast rival leaderboard comparison competitive motivation shame receipts',
  insights: 'analytics statistics reports trends',
  fitness: 'gym workout exercise muscles strength pushup pullup training splits',
  money: 'finances budget expenses spending income transactions',
  focus: 'work timer pomodoro productivity study',
  journal: 'wellbeing health reflection mood sleep water diary',
  gaming: 'gaming play sessions wins losses',
  trackers: 'custom fields spaces tracking',
  assistant: 'ai assistant copilot configure app',
  settings:
    'preferences theme dark light system profile backup export import restore currency budget',
};

export function commandCatalog(state: LifeState): Command[] {
  const pages: Command[] = tabOptions(state.trackers).map((option) => ({
    id: `page:${option.target}`,
    title: option.label,
    subtitle: option.target.startsWith('tracker:') ? 'Your custom space' : 'Open section',
    icon: option.icon,
    group: 'Pages',
    keywords: [
      aliases[option.target],
      state.navigation.tabs.find((pin) => pin.target === option.target)?.label,
    ]
      .filter(Boolean)
      .join(' '),
    destination: { path: option.path },
  }));
  pages.push(
    {
      id: 'page:tabs',
      title: 'Customize tabs',
      subtitle: 'Pin, rename & arrange your favorites',
      icon: 'sliders',
      group: 'Pages',
      keywords: 'navigation tabbar shortcuts bottom bar',
      destination: { path: '/customize-tabs' },
    },
    {
      id: 'page:more',
      title: 'More',
      subtitle: 'Browse every section',
      icon: 'more',
      group: 'Pages',
      destination: { path: '/more' },
    },
  );
  const actions: Command[] = [];
  const route = (
    id: string,
    title: string,
    subtitle: string,
    icon: string,
    path: string,
    command: string,
    keywords = '',
    item?: string,
  ) =>
    actions.push({
      id: `action:${id}`,
      title,
      subtitle,
      icon,
      group: 'Actions',
      keywords,
      destination: { path, command, item },
    });
  const log = (kind: EntryKind, title: string, keywords: string, icon: string) =>
    actions.push({
      id: `log:${kind}`,
      title,
      subtitle: 'Open a new log',
      icon,
      group: 'Actions',
      keywords,
      destination: { log: kind },
    });
  log('activity', 'Log a moment', 'add activity time entry session', 'plus');
  log('expense', 'Log an expense', 'add money spending spent payment purchase', 'wallet');
  log('income', 'Log income', 'add money salary earnings', 'arrow-down');
  log('journal', 'Write a reflection', 'add journal diary mood note', 'book');
  log('water', 'Log water', 'drink hydration health', 'drop');
  log('sleep', 'Log sleep', 'rest bedtime health', 'moon');
  log('game', 'Log a game session', 'gaming play win loss', 'game');
  route(
    'rival',
    'Add a rival result',
    'Compare the same seven days',
    'flame',
    '/guilt',
    'rival',
    'hall of guilt leaderboard manual benchmark',
  );
  route(
    'workout',
    state.activeWorkoutId ? 'Resume workout' : 'Start workout',
    'Choose a split or a free workout',
    'dumbbell',
    '/fitness',
    'workout',
    'gym training session',
  );
  route(
    'exercise',
    'Create an exercise',
    'Weighted, bodyweight or timed',
    'plus',
    '/fitness',
    'exercise',
    'custom gym pushup pullup',
  );
  route(
    'split',
    'Create a workout split',
    'Build your own training plan',
    'layers',
    '/fitness',
    'split',
    'gym routine custom',
  );
  route(
    'library',
    'Exercise library',
    'Browse exercises & muscles',
    'dumbbell',
    '/fitness',
    'library',
    'pushup pullup strength gym',
  );
  route(
    'splits',
    'Workout splits',
    'Your saved training plans',
    'layers',
    '/fitness',
    'splits',
    'gym routine',
  );
  route(
    'workout-history',
    'Workout history',
    'Review your past sessions',
    'chart',
    '/fitness',
    'history',
    'gym progress strength',
  );
  route(
    'habit',
    'Create a habit',
    'Set a daily intention',
    'check-circle',
    '/habits',
    'create',
    'new routine add',
  );
  route(
    'goal',
    'Create a goal',
    'Set a target & deadline',
    'target',
    '/goals',
    'create',
    'new intention milestone add',
  );
  route(
    'daily-goals',
    'Today’s checklist',
    'Daily habits & daily goals',
    'calendar',
    '/calendar',
    'today',
    'add daily goal complete dot',
  );
  route(
    'activity',
    'Create an activity',
    'Choose your own metrics',
    'running',
    '/activities',
    'create',
    'add custom sport',
  );
  route(
    'tracker',
    'Create a tracker',
    'Build your own fields',
    'layers',
    '/trackers',
    'create',
    'add custom space',
  );
  route(
    'horizon',
    'Edit life horizon',
    'Birthday & estimated lifespan',
    'clock',
    '/days-left',
    'setup',
    'time left days left countdown profile basics',
  );
  route(
    'life-yearly',
    'Open yearly life view',
    "What's left · one year at a time",
    'calendar',
    '/days-left',
    'yearly',
    'yearly life dots calendar birth horizon year',
  );
  route(
    'countdown',
    'Create a countdown',
    'Life, a goal or a custom milestone',
    'clock',
    '/days-left',
    'countdown',
    'add days left deadline chart timer',
  );
  for (const c of state.countdowns || []) {
    route(
      `countdown:${c.id}`,
      c.title,
      'Open countdown timeline',
      'clock',
      '/days-left',
      'countdown-chart',
      'days left milestone goal progress chart',
      c.id,
    );
  }
  for (const t of state.trackers) {
    const path = `/tracker/${encodeURIComponent(t.id)}`;
    route(
      `log:${t.id}`,
      `Log ${t.name}`,
      'Record a session in your custom space',
      trackerIcon(t),
      path,
      'log',
      `${t.description} ${t.fields.map((f) => f.name).join(' ')}`,
    );
    route(
      `edit:${t.id}`,
      `Edit ${t.name}`,
      'Customize fields & metrics',
      'settings',
      path,
      'edit',
      'activity tracker settings',
    );
  }
  for (const t of TRACKER_TEMPLATES.filter(
    (t) => !state.trackers.some((existing) => existing.templateId === t.templateId && t.templateId),
  )) {
    route(
      `template:${t.name}`,
      `Set up ${t.name}`,
      'Review this template before saving',
      t.icon,
      '/trackers',
      'template',
      `${t.description} add sport tracker`,
      t.name,
    );
  }
  const records: Command[] = state.entries.map((e) => ({
    id: `entry:${e.id}`,
    title: e.title,
    subtitle: `${e.kind} · ${new Date(e.at).toLocaleDateString()}`,
    icon: entryIcon(e),
    group: 'Records',
    keywords: `${e.notes || ''} ${e.category || ''} ${e.space} ${state.trackers.find((t) => t.id === e.trackerId)?.name || ''}`,
    destination: { path: `/timeline?entry=${encodeURIComponent(e.id)}` },
  }));
  for (const h of state.habits)
    records.push({
      id: `habit:${h.id}`,
      title: h.title,
      subtitle: 'Habit · edit your daily intention',
      icon: h.icon,
      group: 'Records',
      keywords: `habit routine ${h.target}`,
      destination: { path: '/habits', command: 'edit', item: h.id },
    });
  for (const g of state.goals)
    records.push({
      id: `goal:${g.id}`,
      title: g.title,
      subtitle: `Goal · ${g.current} / ${g.target} ${g.unit}`,
      icon: 'target',
      group: 'Records',
      keywords: `goal milestone ${g.space}`,
      destination: { path: '/goals', command: 'edit', item: g.id },
    });
  return [...pages, ...actions, ...records];
}

const normalize = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export function searchCommands(catalog: Command[], query: string, group = 'All'): Command[] {
  const needle = normalize(query);
  const tokens = needle.split(/\s+/).filter(Boolean);
  return catalog
    .filter((command) => group === 'All' || command.group === group)
    .map((command, order) => {
      const title = normalize(command.title);
      const keywords = normalize(command.keywords || '');
      const searchable = `${title} ${keywords} ${normalize(command.subtitle)}`;
      if (!tokens.every((token) => searchable.includes(token))) return null;
      const score = !needle
        ? 0
        : title === needle
          ? 100
          : title.startsWith(needle)
            ? 80
            : title.includes(needle)
              ? 60
              : tokens.every((token) => title.includes(token))
                ? 50
                : keywords.includes(needle)
                  ? 40
                  : 20;
      return { command, order, score };
    })
    .filter((item): item is NonNullable<typeof item> => !!item)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ command }) => command);
}
