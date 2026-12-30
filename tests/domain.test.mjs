import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
// Exercise the real domain modules without loading the React Native runtime.
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docit-tests-'));
const modules = [
  'data/types',
  'data/privacy',
  'data/reminders',
  'data/widgets',
  'data/recap',
  'lib/recap-art',
  'data/guilt',
  'data/money',
  'data/muscles',
  'data/navigation',
  'data/commands',
  'data/countdowns',
  'data/activities',
  'data/catalog',
  'data/fitness',
  'data/seed',
  'data/workspace',
  'data/validation',
  'data/actions',
  'data/calendar',
  'data/days-left',
  'lib/format',
  'lib/anatomy-camera',
  'lib/copilot',
];
for (const name of modules) {
  const source = fs.readFileSync(new URL(`../src/${name}.ts`, import.meta.url), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const target = path.join(root, `${name}.js`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, output);
}
const require = createRequire(import.meta.url);
const { createState: createEmptyState } = require(path.join(root, 'data/seed.js'));
const { defaultActivities } = require(path.join(root, 'data/activities.js'));
// Small test-only fixtures. The shipped application never contains sample records.
function createState(withRecords = true) {
  const state = createEmptyState();
  state.trackers = defaultActivities();
  if (withRecords) {
    const at = new Date().toISOString();
    state.entries = [
      {
        id: 'fixture-entry',
        kind: 'workout',
        title: 'Test session',
        space: 'fitness',
        at,
        duration: 1800,
      },
    ];
    state.habits = [
      {
        id: 'fixture-habit',
        title: 'Test habit',
        target: 'Once a day',
        icon: 'check-circle',
        createdAt: at,
        completions: [],
      },
    ];
    state.workouts = [
      {
        id: 'fixture-workout',
        title: 'Test session',
        at,
        endedAt: at,
        sets: [{ id: 'fixture-set', exerciseId: 'bench', weight: 20, reps: 8, done: true }],
      },
    ];
  }
  return state;
}
const { parseBackup, validateState } = require(path.join(root, 'data/validation.js'));
const { startTimerState, pauseTimerState, finishTimerState, toggleHabitState } = require(
  path.join(root, 'data/actions.js'),
);
const { timerSeconds, dayKey, streak } = require(path.join(root, 'lib/format.js'));
const { localCopilot } = require(path.join(root, 'lib/copilot.js'));
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
test('clean workspaces and user records round-trip through JSON backup', () => {
  for (const demo of [true, false]) {
    const s = createState(demo);
    assert.equal(validateState(s), true);
    assert.deepEqual(parseBackup(JSON.stringify(s)), s);
  }
});
test('malformed nested records and unsupported versions are rejected without mutation', () => {
  const good = createState();
  const original = JSON.stringify(good);
  for (const mutate of [
    (s) => {
      s.version = 999;
    },
    (s) => {
      s.entries[0].at = 'invalid';
    },
    (s) => {
      s.habits[0].completions = [null];
    },
    (s) => {
      s.workouts[0].sets[0].reps = -1;
    },
    (s) => {
      s.workouts[0].sets[0].exerciseId = 'unknown';
    },
    (s) => {
      s.entries.push(s.entries[0]);
    },
    (s) => {
      s.profile.focusGoal = 30;
    },
    (s) => {
      s.activeWorkoutId = 'missing';
    },
  ]) {
    const bad = JSON.parse(original);
    mutate(bad);
    assert.throws(() => parseBackup(JSON.stringify(bad)));
  }
  assert.equal(JSON.stringify(good), original);
  assert.throws(() => parseBackup('{not json}'));
});
test('timer counts real elapsed time across reload and excludes paused time', () => {
  let state = startTimerState(createState(false), 'Write a chapter', 'work', 25, 100000);
  state = parseBackup(JSON.stringify(state));
  assert.equal(timerSeconds(state.timer, 175000), 75);
  state = pauseTimerState(state, 175000);
  assert.equal(timerSeconds(state.timer, 205000), 75);
  state = pauseTimerState(state, 205000);
  assert.equal(timerSeconds(state.timer, 250000), 120);
  state = finishTimerState(state, 250000);
  assert.equal(state.timer, null);
  assert.equal(state.entries[0].duration, 120);
  assert.equal(state.entries[0].title, 'Write a chapter');
  assert.equal(finishTimerState(state, 300000), state);
});
test('running timer is never silently replaced, and games go to the game shelf', () => {
  const state = startTimerState(createState(false), 'Chess', 'gaming', 60, 100000);
  assert.equal(startTimerState(state, 'Other', 'work', 25, 110000), state);
  const ended = finishTimerState(state, 160000);
  assert.equal(ended.entries[0].kind, 'game');
  assert.equal(ended.entries[0].duration, 60);
});
test('habit toggles are reversible and streaks tolerate today not being complete', () => {
  const initial = createState();
  const id = initial.habits[0].id;
  const toggled = toggleHabitState(initial, id);
  assert.notDeepEqual(toggled.habits[0], initial.habits[0]);
  assert.deepEqual(toggleHabitState(toggled, id).habits, initial.habits);
  const today = new Date(2026, 11, 22, 12);
  assert.equal(dayKey(today), '2026-12-22');
  assert.equal(streak(['2026-12-19', '2026-12-20', '2026-12-21'], today), 3);
  assert.equal(streak(['2026-12-19', '2026-12-21', '2026-12-22'], today), 2);
});
test('copilot creates editable template and custom proposals without mutating the workspace', async () => {
  const state = createState(false);
  const before = JSON.stringify(state);
  for (const prompt of ['Track my reading', 'Track swimming', 'Track badminton', 'Track cricket']) {
    const reply = await localCopilot.reply(prompt, state);
    assert.ok(reply.proposal);
    assert.ok(reply.proposal.fields.length > 1);
    assert.equal(validateState({ ...state, trackers: [reply.proposal] }), true);
  }
  const reply = await localCopilot.reply(
    'Track my plants with name, water amount, and notes',
    state,
  );
  assert.equal(reply.proposal.name, 'Plants');
  assert.deepEqual(
    reply.proposal.fields.map((f) => f.type),
    ['text', 'number', 'text'],
  );
  assert.equal(JSON.stringify(state), before);
});
test('copilot summary uses stored facts and discloses unsupported open-ended requests', async () => {
  const state = createState(false);
  const summary = await localCopilot.reply('Summarize my day', state);
  assert.match(summary.text, /0 moments/);
  assert.match(summary.text, /0 of 0 habits/);
  const unsupported = await localCopilot.reply('Tell me a story about the moon', state);
  assert.match(unsupported.text, /local setup copilot/);
});

const {
  defaultTabs,
  validTabs,
  movePin,
  nativePath,
  removeTracker,
  visibleTabs,
  tabBarItems,
  replacePin,
  trackerIcon,
} = require(path.join(root, 'data/navigation.js'));
const { trackerEntry } = require(path.join(root, 'data/activities.js'));
test('v1 migration preserves IDs, custom fields and history, and only adds missing sports once', () => {
  const legacy = createState();
  legacy.version = 1;
  delete legacy.navigation;
  legacy.trackers = [
    {
      id: 'my-swim',
      name: 'Swimming',
      description: 'Mine',
      icon: 'waves',
      fields: [{ id: 'lengths', name: 'Lengths', type: 'number', unit: 'laps' }],
    },
  ];
  legacy.entries.push({
    id: 'old-swim',
    kind: 'custom',
    title: 'Swimming',
    space: 'personal',
    at: new Date().toISOString(),
    trackerId: 'my-swim',
    values: { lengths: 24 },
  });
  const before = JSON.stringify(legacy);
  const upgraded = parseBackup(before);
  assert.equal(upgraded.version, 3);
  assert.equal(upgraded.trackers.length, 3);
  assert.equal(upgraded.trackers[0].id, 'my-swim');
  assert.equal(upgraded.trackers[0].category, 'activity');
  assert.deepEqual(upgraded.trackers[0].fields, legacy.trackers[0].fields);
  assert.deepEqual(upgraded.entries, legacy.entries);
  assert.deepEqual(upgraded.workouts, legacy.workouts);
  assert.equal(JSON.stringify(legacy), before);
  assert.deepEqual(parseBackup(JSON.stringify(upgraded)), upgraded);
  upgraded.trackers = [];
  assert.equal(parseBackup(JSON.stringify(upgraded)).trackers.length, 0);
  legacy.entries[0].duration = -1;
  assert.throws(() => parseBackup(JSON.stringify(legacy)));
});
test('tab preferences validate limits, distinct destinations and renamed labels', () => {
  const state = createState(false);
  for (const tabs of [
    [],
    [...defaultTabs(), { target: 'goals' }, { target: 'insights' }],
    [{ target: 'overview' }, { target: 'overview' }],
    [{ target: 'tracker:missing' }],
    [{ target: 'overview', label: '' }],
    [{ target: 'overview', label: 'x'.repeat(17) }],
  ]) {
    assert.equal(validTabs(tabs, state.trackers), false);
    assert.throws(() => parseBackup(JSON.stringify({ ...state, navigation: { tabs } })));
  }
  const tabs = [{ target: 'tracker:sport-swimming', label: 'Pool' }, { target: 'timeline' }];
  assert.equal(validTabs(tabs, state.trackers), true);
  state.navigation.tabs = tabs;
  assert.deepEqual(parseBackup(JSON.stringify(state)).navigation.tabs, tabs);
  assert.equal(nativePath(state, '/tracker/sport-swimming'), '/(tabs)/tab-1');
  assert.equal(nativePath(state, '/timeline?entry=a'), '/(tabs)/tab-2?entry=a');
  assert.equal(nativePath(state, '/fitness'), '/fitness');
  assert.equal(nativePath(state, '/'), '/(tabs)/tab-3');
  assert.equal(nativePath(state, '/more'), '/(tabs)/more');
  const moved = movePin(tabs, 0, 1);
  assert.deepEqual(moved, [tabs[1], tabs[0]]);
  assert.equal(tabs[0].label, 'Pool');
  assert.deepEqual(movePin(tabs, 0, -1), tabs);
});
test('Log stays fixed in the center across short, reordered, and legacy tab preferences', () => {
  const state = createState(false);
  for (const tabs of [
    [],
    [{ target: 'fitness', label: 'Train' }],
    [{ target: 'money' }, { target: 'goals' }],
    defaultTabs(),
    ['overview', 'activities', 'habits', 'money'].map((target) => ({ target })),
  ]) {
    const before = JSON.stringify(tabs);
    const bar = tabBarItems(tabs, state.trackers);
    assert.equal(bar.length, 5);
    assert.equal(bar[2].target, 'log');
    assert.equal(bar[4].target, 'more');
    assert.equal(new Set(bar.map((item) => item.target)).size, 5);
    assert.equal(visibleTabs(tabs, state.trackers).length, 3);
    assert.equal(JSON.stringify(tabs), before);
  }
  assert.equal(validTabs([{ target: 'log' }], state.trackers), false);
  assert.equal(validTabs([{ target: 'more' }], state.trackers), false);
  state.navigation.tabs = ['overview', 'activities', 'habits', 'money'].map((target) => ({
    target,
  }));
  assert.equal(nativePath(state, '/money'), '/money');
  assert.deepEqual(parseBackup(JSON.stringify(state)).navigation.tabs, state.navigation.tabs);
});
test('changing a favorite swaps existing destinations and keeps labels with their section', () => {
  const tabs = [
    { target: 'overview', label: 'Home' },
    { target: 'activities' },
    { target: 'money', label: 'Budget' },
  ];
  const swapped = replacePin(tabs, 0, 'money');
  assert.deepEqual(swapped, [tabs[2], tabs[1], tabs[0]]);
  assert.equal(tabs[0].target, 'overview');
  assert.deepEqual(replacePin(tabs, 1, 'fitness')[1], { target: 'fitness' });
  assert.equal(tabBarItems(swapped, [])[2].target, 'log');
});
test('older sport trackers get recognizable icons while explicit custom icons are preserved', () => {
  for (const sport of ['badminton', 'cricket', 'swimming']) {
    const tracker = { templateId: sport, icon: sport === 'swimming' ? 'waves' : 'activity' };
    assert.equal(trackerIcon(tracker), sport);
    assert.equal(trackerIcon({ ...tracker, icon: 'heart' }), 'heart');
  }
});
test('removing a pinned activity keeps a valid native tab count and retains its history', () => {
  const state = createState(false);
  const tracker = state.trackers[0];
  state.navigation.tabs = [{ target: `tracker:${tracker.id}` }];
  state.entries = [
    { ...trackerEntry(tracker, { minutes: '30', laps: '20' }, 'Good'), id: 'session' },
  ];
  const next = removeTracker(state, tracker.id);
  assert.equal(next.navigation.tabs.length, 1);
  assert.equal(validateState(next), true);
  assert.deepEqual(next.entries, state.entries);
  assert.ok(!next.trackers.some((t) => t.id === tracker.id));
});
test('sport logs preserve optional values, numeric zeros, text overs and duration in seconds', () => {
  const state = createState(false);
  const cricket = state.trackers.find((t) => t.templateId === 'cricket');
  const entry = trackerEntry(cricket, { minutes: '45.5', runs: '0', overs: '4.2' }, ' Practice ');
  assert.equal(entry.duration, 2730);
  assert.equal(entry.space, 'fitness');
  assert.equal(entry.values.runs, 0);
  assert.equal(entry.values.overs, '4.2');
  assert.equal(entry.notes, 'Practice');
  assert.ok(!Object.hasOwn(entry.values, 'wickets'));
  assert.throws(() => trackerEntry(cricket, { runs: '3' }, ''), /Duration/);
  assert.throws(() => trackerEntry(cricket, { minutes: '-1' }, ''), /nonnegative/);
  assert.throws(() => trackerEntry(cricket, { minutes: 'NaN' }, ''), /nonnegative/);
  assert.equal(validateState({ ...state, entries: [{ ...entry, id: 'session' }] }), true);
});

test('brand new workspaces contain no example records, profile, chats or trackers', () => {
  const state = createEmptyState();
  for (const key of [
    'entries',
    'habits',
    'goals',
    'calendarDays',
    'countdowns',
    'workouts',
    'customExercises',
    'workoutPlans',
    'trackers',
    'messages',
  ])
    assert.deepEqual(state[key], []);
  assert.equal(state.demo, false);
  assert.equal(state.version, 3);
  assert.equal(state.profile.name, '');
  assert.equal(state.profile.monthlyBudget, 0);
  assert.equal(state.timer, null);
  assert.deepEqual(parseBackup(JSON.stringify(state)), state);
});

test('the requested fresh start runs once and never erases newly recorded progress', () => {
  const { hydrateWorkspace } = require(path.join(root, 'data/workspace.js'));
  for (const version of [1, 2]) {
    const legacy = { ...createState(), version };
    const clean = hydrateWorkspace(JSON.stringify(legacy));
    assert.deepEqual(clean, createEmptyState());
    const saved = {
      ...clean,
      entries: [
        {
          id: 'real-progress',
          kind: 'activity',
          title: 'First walk',
          space: 'fitness',
          at: new Date().toISOString(),
          duration: 600,
        },
      ],
    };
    assert.deepEqual(hydrateWorkspace(JSON.stringify(saved)), saved);
    assert.equal(parseBackup(JSON.stringify(legacy)).entries.length, 1);
  }
});

const gym = require(path.join(root, 'data/fitness.js'));
const { EXERCISES } = require(path.join(root, 'data/catalog.js'));
const customMovement = {
  id: 'custom-diamond',
  name: 'Diamond push-up',
  muscle: 'Chest',
  secondary: 'Triceps',
  equipment: 'None',
  cue: 'My own notes',
  tracking: 'bodyweight',
};
test('gym additions upgrade old v3 backups without erasing any records', () => {
  const legacy = createState();
  delete legacy.customExercises;
  delete legacy.workoutPlans;
  const original = JSON.stringify(legacy);
  const restored = parseBackup(original);
  assert.deepEqual(restored.customExercises, []);
  assert.deepEqual(restored.workoutPlans, []);
  assert.deepEqual(restored.workouts, legacy.workouts);
  assert.deepEqual(restored.entries, legacy.entries);
  assert.equal(JSON.stringify(legacy), original);
  // Misleading legacy IDs must still describe the originally logged movement.
  assert.equal(EXERCISES.find((e) => e.id === 'pullup').name, 'Lat pulldown');
  assert.equal(EXERCISES.find((e) => e.id === 'plank').name, 'Weighted crunch');
  assert.equal(EXERCISES.find((e) => e.id === 'pull-up').name, 'Pull-up');
});
test('custom exercise and split survive backup, workout creation, and template edits', () => {
  const state = createState(false);
  state.customExercises = [customMovement];
  const hold = EXERCISES.find((e) => e.id === 'plank-hold');
  const plan = {
    id: 'my-split',
    name: 'My upper day',
    notes: 'Mon / Thu',
    exercises: [
      { ...gym.planItem(customMovement), sets: 2, reps: 12, weight: 0 },
      { ...gym.planItem(hold), sets: 1, seconds: 45 },
    ],
  };
  state.workoutPlans = [plan];
  let active = gym.startWorkoutState(parseBackup(JSON.stringify(state)), plan.name, plan.exercises);
  const workout = active.workouts[0];
  assert.equal(workout.sets.length, 3);
  assert.equal(workout.sets[0].reps, 12);
  assert.equal(workout.sets[0].weight, 0);
  assert.equal(workout.sets[2].seconds, 45);
  assert.equal(new Set(workout.sets.map((s) => s.id)).size, 3);
  active.workoutPlans[0].exercises[0].reps = 99;
  assert.equal(workout.sets[0].reps, 12);
  active.workoutPlans = [];
  active = parseBackup(JSON.stringify(active));
  assert.equal(active.workouts[0].sets[0].exerciseId, customMovement.id);
  assert.equal(gym.startWorkoutState(active, 'Another', []), active);
  assert.equal(validateState(active), true);
});
test('bodyweight reps and timed holds use correct units and external volume', () => {
  const bw = gym.createSets(customMovement, {
    ...gym.planItem(customMovement),
    sets: 1,
    reps: 15,
  })[0];
  const hold = gym.createSets(EXERCISES.find((e) => e.id === 'plank-hold'))[0];
  assert.equal(gym.canCompleteSet(bw), true);
  assert.equal(gym.canCompleteSet({ ...bw, reps: 0 }), false);
  assert.equal(gym.canCompleteSet({ ...bw, reps: 1.5 }), false);
  assert.equal(gym.canCompleteSet({ ...bw, weight: -1 }), false);
  assert.equal(gym.canCompleteSet(hold), true);
  assert.equal(gym.canCompleteSet({ ...hold, seconds: 0 }), false);
  assert.equal(gym.canCompleteSet({ ...hold, seconds: NaN }), false);
  const workout = {
    id: 'mixed',
    title: 'Mixed',
    at: new Date().toISOString(),
    sets: [
      { ...bw, done: true },
      { ...hold, done: true },
      { ...bw, id: 'weighted', weight: 5, reps: 10, done: true },
      { ...bw, id: 'unfinished', weight: 100, done: false },
    ],
  };
  assert.equal(gym.workoutVolume(workout), 50);
  assert.equal(gym.setDescription(bw), '15 reps · bodyweight');
  assert.equal(gym.setDescription(hold), '30 sec');
  assert.equal(gym.setValue(bw), 15);
  assert.equal(gym.setValue(hold), 30);
  assert.match(gym.workoutSummary(workout), /25 reps · 30 sec holds · 50 kg volume/);
});
test('free workouts, searchable bodyweight names, and reusable session splits', () => {
  const state = createState(false);
  const started = gym.startWorkoutState(state, '  My freestyle session  ', []);
  assert.equal(started.workouts[0].title, 'My freestyle session');
  assert.deepEqual(started.workouts[0].sets, []);
  assert.equal(gym.startWorkoutState(state, ' ', []), state);
  const push = EXERCISES.find((e) => e.id === 'push-up');
  assert(gym.searchExercises(EXERCISES, 'pushup').some((e) => e.id === push.id));
  assert(gym.searchExercises(EXERCISES, 'pull up').some((e) => e.id === 'pull-up'));
  const workout = { ...started.workouts[0], sets: gym.createSets(push) };
  const plan = gym.planFromWorkout(workout);
  assert.equal(plan.exercises[0].sets, 3);
  assert.equal(plan.exercises[0].weight, 0);
  assert.equal(plan.exercises[0].reps, 10);
  assert.notEqual(plan.id, workout.id);
});
test('gym backup validation rejects dangling exercises, invalid templates, and changed units', () => {
  const good = createState(false);
  good.customExercises = [customMovement];
  good.workoutPlans = [
    { id: 'p', name: 'Custom', notes: '', exercises: [gym.planItem(customMovement)] },
  ];
  good.workouts = [
    {
      id: 'w',
      title: 'Custom',
      at: new Date().toISOString(),
      sets: gym.createSets(customMovement),
    },
  ];
  const original = JSON.stringify(good);
  for (const mutate of [
    (s) => s.customExercises.push(s.customExercises[0]),
    (s) => {
      s.customExercises[0].id = 'bench';
    },
    (s) => {
      s.customExercises[0].tracking = 'unknown';
    },
    (s) => {
      s.customExercises = [];
    },
    (s) => {
      s.workoutPlans[0].exercises[0].exerciseId = 'missing';
    },
    (s) => {
      s.workoutPlans[0].exercises[0].sets = 0;
    },
    (s) => {
      s.workoutPlans[0].exercises[0].sets = 2.5;
    },
    (s) => {
      s.workoutPlans[0].exercises[0].sets = 51;
    },
    (s) => {
      s.workoutPlans[0].exercises.push(s.workoutPlans[0].exercises[0]);
    },
    (s) => {
      s.workouts[0].sets[0].tracking = 'time';
    },
    (s) => {
      s.workouts[0].sets[0].tracking = 'timed';
    },
  ]) {
    const bad = JSON.parse(original);
    mutate(bad);
    assert.throws(() => parseBackup(JSON.stringify(bad)));
  }
  assert.equal(JSON.stringify(good), original);
});

const dots = require(path.join(root, 'data/calendar.js'));
const dateA = '2028-02-28',
  dateB = '2028-02-29',
  dateC = '2028-03-01';
const dailyHabit = {
  id: 'daily-habit',
  title: 'Read',
  target: '10 pages',
  icon: 'book',
  createdAt: '2028-02-01T12:00:00',
  completions: [],
};
test('dot completion requires every daily habit and goal, and reverses immediately', () => {
  let state = createEmptyState();
  assert.equal(dots.dayProgress(state, dateA, dateA).status, 'empty');
  state = dots.saveHabit(state, dailyHabit, dateA);
  state = dots.saveDailyGoal(state, dateA, 'Workout', undefined, dateA);
  const goal = state.calendarDays.find((d) => d.date === dateA).goals[0];
  assert.equal(dots.dayProgress(state, dateA, dateA).total, 2);
  assert.equal(dots.dayProgress(state, dateA, dateA).status, 'pending');
  state = dots.toggleDayHabit(state, dailyHabit.id, dateA, dateA);
  assert.equal(dots.dayProgress(state, dateA, dateA).status, 'partial');
  state = dots.toggleDailyGoal(state, dateA, goal.id, dateA);
  assert.equal(dots.dayProgress(state, dateA, dateA).status, 'complete');
  state = dots.toggleDayHabit(state, dailyHabit.id, dateA, dateA);
  assert.equal(dots.dayProgress(state, dateA, dateA).status, 'partial');
  state = dots.setDayHabits(state, dateA, false, dateA);
  assert.equal(dots.dayProgress(state, dateA, dateA).status, 'complete');
  state = dots.removeDailyGoal(state, dateA, goal.id, dateA);
  assert.equal(dots.dayProgress(state, dateA, dateA).status, 'empty');
  assert.equal(validateState(state), true);
});
test('future planning cannot earn completed dots or tick habits early', () => {
  let state = dots.saveHabit(createEmptyState(), dailyHabit, dateA);
  state = dots.saveDailyGoal(state, dateC, 'Plan ahead', undefined, dateA);
  const goal = state.calendarDays.find((d) => d.date === dateC).goals[0];
  assert.equal(dots.dayProgress(state, dateC, dateA).status, 'planned');
  assert.equal(dots.toggleDailyGoal(state, dateC, goal.id, dateA), state);
  assert.equal(dots.toggleDayHabit(state, dailyHabit.id, dateC, dateA), state);
  assert.equal(state.calendarDays.find((d) => d.date === dateC).habits, undefined);
  assert.equal(dots.toggleDayHabit(state, dailyHabit.id, '2028-01-01', dateA), state);
});
test('past dots survive habit renaming, deletion, and new habits without fabricating history', () => {
  let state = dots.saveHabit(createEmptyState(), dailyHabit, dateA);
  state = dots.toggleDayHabit(state, dailyHabit.id, dateA, dateA);
  state = dots.saveHabit(state, { ...state.habits[0], title: 'Read more' }, dateB);
  assert.equal(dots.resolveDay(state, dateA, dateB).habits[0].title, 'Read');
  state = dots.saveHabit(
    state,
    { ...dailyHabit, id: 'new', title: 'Walk', createdAt: '2028-02-29T12:00:00' },
    dateB,
  );
  assert.equal(dots.dayProgress(state, dateA, dateB).total, 1);
  assert.equal(dots.dayProgress(state, dateA, dateB).status, 'complete');
  state = dots.removeHabit(state, dailyHabit.id, dateB);
  assert.equal(dots.dayProgress(state, dateA, dateB).status, 'complete');
  assert.equal(dots.dayProgress(state, dateB, dateB).status, 'pending');
  state = dots.toggleDayHabit(state, dailyHabit.id, dateA, dateB);
  assert.equal(dots.dayProgress(state, dateA, dateB).status, 'pending');
  assert.equal(dots.dayProgress(state, '2028-01-31', dateB).status, 'empty');
  assert.deepEqual(parseBackup(JSON.stringify(state)), state);
});
test('calendar dates cover leap years, month boundaries, and DST without UTC shifts', () => {
  assert.equal(dots.validDayKey('2028-02-29'), true);
  for (const date of ['2027-02-29', '2028-02-30', '2028-13-01', '2028-2-01', 'wrong', null])
    assert.equal(dots.validDayKey(date), false);
  assert.equal(dots.monthDays(2028, 1).filter(Boolean).length, 29);
  assert.equal(dots.monthDays(2027, 1).filter(Boolean).length, 28);
  assert.equal(dots.offsetDay('2028-12-31', 1), '2029-01-01');
  const tz = process.env.TZ;
  try {
    for (const zone of ['America/Los_Angeles', 'Asia/Kolkata', 'Pacific/Auckland']) {
      process.env.TZ = zone;
      assert.equal(dayKey(dots.calendarDate('2028-03-12')), '2028-03-12');
      assert.equal(dots.offsetDay('2028-03-11', 1), '2028-03-12');
      assert.equal(dots.offsetDay('2028-03-12', 1), '2028-03-13');
      assert.equal(dots.offsetDay('2028-11-05', 1), '2028-11-06');
    }
  } finally {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  }
});
test('calendar streak tolerates unfinished today but stops on empty or missed days', () => {
  let state = createEmptyState();
  for (const date of [dateA, dateB]) {
    state = dots.saveDailyGoal(state, date, 'Daily goal', undefined, dateC);
    const id = state.calendarDays.find((d) => d.date === date).goals[0].id;
    state = dots.toggleDailyGoal(state, date, id, dateC);
  }
  assert.equal(dots.dotStreak(state, dateC), 2);
  state = dots.saveDailyGoal(state, dateC, 'Today', undefined, dateC);
  assert.equal(dots.dotStreak(state, dateC), 2);
  state = dots.toggleDailyGoal(
    state,
    dateC,
    state.calendarDays.find((d) => d.date === dateC).goals[0].id,
    dateC,
  );
  assert.equal(dots.dotStreak(state, dateC), 3);
  assert.equal(dots.dotStreak(state, '2028-03-03'), 0);
});
test('old backups gain an empty calendar and invalid calendar records never overwrite data', () => {
  const old = createState();
  delete old.calendarDays;
  const upgraded = parseBackup(JSON.stringify(old));
  assert.deepEqual(upgraded.calendarDays, []);
  assert.deepEqual(upgraded.entries, old.entries);
  let state = dots.saveDailyGoal(upgraded, dateA, 'Read', undefined, dateA);
  const original = JSON.stringify(state);
  for (const mutate of [
    (s) => {
      s.calendarDays[0].date = '2028-02-30';
    },
    (s) => {
      s.calendarDays.push(s.calendarDays[0]);
    },
    (s) => {
      s.calendarDays[0].goals[0].done = 'yes';
    },
    (s) => {
      s.calendarDays[0].goals[0].title = ' ';
    },
    (s) => {
      s.calendarDays[0].goals.push(s.calendarDays[0].goals[0]);
    },
    (s) => {
      s.calendarDays[0].includeHabits = 1;
    },
    (s) => {
      s.calendarDays[0].habits = [{ id: 'h', title: 'Read', target: '', done: 'yes' }];
    },
  ]) {
    const bad = JSON.parse(original);
    mutate(bad);
    assert.throws(() => parseBackup(JSON.stringify(bad)));
  }
  assert.equal(JSON.stringify(state), original);
  assert.equal(dots.saveDailyGoal(state, '2028-02-30', 'Bad date', undefined, dateA), state);
});

const lifeClock = require(path.join(root, 'data/days-left.js'));
test('Days left validates actual birthdays, the 90-year input window, and the 88-year cap', () => {
  const today = '2026-12-24';
  assert.equal(lifeClock.birthdayFromParts('29', '2', '2000'), '2000-02-29');
  assert.equal(lifeClock.birthdayFromParts('29', '2', '2001'), '');
  assert.equal(lifeClock.birthdayFromParts('31', '4', '2000'), '');
  assert.equal(lifeClock.birthdayFromParts('1', '1', '99'), '');
  assert.equal(lifeClock.horizonError('1936-12-24', 88, today), '');
  assert.match(lifeClock.horizonError('1936-12-23', 88, today), /90/);
  assert.match(lifeClock.horizonError('2026-12-25', 88, today), /future/);
  for (const age of [0, -1, 88.1, 89, 90, Infinity, NaN])
    assert.match(lifeClock.horizonError('2000-01-01', age, today), /1 to 88/);
  const original = createState();
  assert.equal(lifeClock.saveLifeHorizon(original, '2000-02-30', 88, 'Test', today), original);
});
test('Days left countdown derives all totals from the target instant and never becomes negative', () => {
  const horizon = { birthDate: '2000-02-29', lifespanYears: 1, configuredOn: '2000-03-01' };
  assert.equal(lifeClock.horizonDay(horizon), '2001-02-28');
  const end = lifeClock.horizonTimestamp(horizon);
  assert.deepEqual(lifeClock.timeLeft(horizon, end - 90061000), {
    seconds: 90061,
    minutes: 1501,
    hours: 25,
    days: 1,
    reached: false,
  });
  assert.equal(lifeClock.timeLeft(horizon, end - 1).seconds, 1);
  for (const now of [end, end + 100000000000])
    assert.deepEqual(lifeClock.timeLeft(horizon, now), {
      seconds: 0,
      minutes: 0,
      hours: 0,
      days: 0,
      reached: true,
    });
  assert.equal(
    lifeClock.timeLeft(horizon, end - 80000).seconds -
      lifeClock.timeLeft(horizon, end - 50000).seconds,
    30,
  );
});
test('life dots use elapsed local dates, exclude dates outside the chosen horizon, and include leap day', () => {
  const horizon = { birthDate: '2000-02-29', lifespanYears: 1, configuredOn: '2000-03-01' };
  assert.equal(lifeClock.lifeDotStatus(horizon, '2000-02-28', '2000-03-01'), 'outside');
  assert.equal(lifeClock.lifeDotStatus(horizon, '2000-02-29', '2000-03-01'), 'lived');
  assert.equal(lifeClock.lifeDotStatus(horizon, '2000-03-01', '2000-03-01'), 'today');
  assert.equal(lifeClock.lifeDotStatus(horizon, '2000-03-02', '2000-03-01'), 'remaining');
  assert.equal(lifeClock.lifeDotStatus(horizon, '2001-02-28', '2000-03-01'), 'outside');
  assert.equal(lifeClock.lifeYear(horizon, 2000, '2000-03-01').flat().length, 366);
  assert.equal(
    lifeClock
      .lifeYear(horizon, 2000, '2000-03-01')
      .flat()
      .filter((d) => d.status === 'lived').length,
    1,
  );
  assert.deepEqual(lifeClock.horizonYears({ ...horizon, birthDate: '2000-01-01' }), {
    first: 2000,
    last: 2000,
  });
  assert.equal(lifeClock.lifeProgress(horizon, '2000-03-01').daysLived, 1);
  assert.equal(lifeClock.lifeProgress(horizon, '2002-03-01').fraction, 1);
});
test('birthday anniversaries and lived-day counts are stable across timezones and daylight saving', () => {
  const previous = process.env.TZ;
  try {
    for (const timezone of ['America/Los_Angeles', 'Asia/Kolkata', 'Pacific/Auckland']) {
      process.env.TZ = timezone;
      const horizon = { birthDate: '2000-03-10', lifespanYears: 24, configuredOn: '2020-01-01' };
      assert.equal(lifeClock.horizonDay(horizon), '2024-03-10');
      assert.equal(dayKey(new Date(lifeClock.horizonTimestamp(horizon))), '2024-03-10');
      const acrossDST = { ...horizon, birthDate: '2024-03-09', lifespanYears: 1 };
      assert.equal(lifeClock.lifeProgress(acrossDST, '2024-03-11').daysLived, 2);
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
test('profile horizon survives backups and aging, while invalid imports preserve existing data', () => {
  const original = createState();
  assert.equal(parseBackup(JSON.stringify(original)).profile.lifeHorizon, undefined);
  const configured = lifeClock.saveLifeHorizon(original, '1930-01-01', 88, ' QA ', '2020-01-01');
  assert.equal(configured.profile.name, 'QA');
  assert.deepEqual(configured.entries, original.entries);
  assert.deepEqual(parseBackup(JSON.stringify(configured)), configured);
  assert.equal(lifeClock.validLifeHorizon(configured.profile.lifeHorizon), true);
  const raw = JSON.stringify(configured);
  for (const patch of [
    { lifespanYears: 89 },
    { lifespanYears: '88' },
    { birthDate: '2030-01-01' },
    { birthDate: '1929-12-31' },
    { birthDate: '1930-02-30' },
    { configuredOn: undefined },
  ]) {
    const bad = JSON.parse(raw);
    Object.assign(bad.profile.lifeHorizon, patch);
    assert.throws(() => parseBackup(JSON.stringify(bad)));
    assert.equal(JSON.stringify(configured), raw);
  }
});

const { commandCatalog, searchCommands } = require(path.join(root, 'data/commands.js'));
test('global search finds all destinations and natural aliases from any section', () => {
  const state = createState(false);
  const catalog = commandCatalog(state);
  for (const section of require(path.join(root, 'data/navigation.js')).SECTIONS) {
    assert.ok(
      catalog.some(
        (command) => command.group === 'Pages' && command.destination.path === section.path,
      ),
    );
  }
  assert.equal(searchCommands(catalog, 'time left')[0].destination.path, '/days-left');
  assert.equal(searchCommands(catalog, '  TIME   LEFT  ')[0].destination.path, '/days-left');
  assert.equal(searchCommands(catalog, 'tabbar')[0].destination.path, '/customize-tabs');
  assert.equal(searchCommands(catalog, 'pomodoro')[0].destination.path, '/focus');
  assert.equal(searchCommands(catalog, 'no-such-space-xyz').length, 0);
});
test('search indexes custom names, renamed pins, actions and record notes without changing data', () => {
  const state = createState();
  const cricket = state.trackers.find((t) => t.templateId === 'cricket');
  assert.ok(cricket);
  cricket.name = 'Weekend cricket';
  state.navigation.tabs = [{ target: `tracker:${cricket.id}`, label: 'My matches' }];
  state.entries[0].notes = 'Personal best at the riverside';
  const before = JSON.stringify(state);
  const catalog = commandCatalog(state);
  const action = searchCommands(catalog, 'log weekend cricket')[0];
  assert.equal(action.destination.command, 'log');
  assert.equal(action.destination.path, `/tracker/${encodeURIComponent(cricket.id)}`);
  assert.equal(
    nativePath(state, action.destination.path + '?command=log&request=1'),
    '/(tabs)/tab-1?command=log&request=1',
  );
  assert.equal(searchCommands(catalog, 'my matches')[0].destination.path, action.destination.path);
  assert.equal(
    searchCommands(catalog, 'riverside')[0].destination.path,
    '/timeline?entry=fixture-entry',
  );
  assert.ok(
    searchCommands(catalog, 'test habit').some((c) => c.destination.item === 'fixture-habit'),
  );
  assert.equal(searchCommands(catalog, '', 'All').length, catalog.length);
  assert.ok(searchCommands(catalog, '', 'All').some((c) => c.group === 'Records'));
  assert.ok(searchCommands(catalog, 'log', 'Actions').every((c) => c.group === 'Actions'));
  assert.ok(searchCommands(catalog, '', 'Records').length > 0);
  assert.equal(new Set(catalog.map((c) => c.id)).size, catalog.length);
  assert.equal(JSON.stringify(state), before);
});
test('search opens setup and forms instead of inventing or saving records', () => {
  const state = createEmptyState();
  const catalog = commandCatalog(state);
  assert.equal(searchCommands(catalog, 'cricket')[0].destination.path, '/trackers');
  assert.equal(searchCommands(catalog, 'cricket')[0].destination.command, 'template');
  assert.equal(searchCommands(catalog, 'log expense')[0].destination.log, 'expense');
  assert.equal(searchCommands(catalog, 'create habit')[0].destination.command, 'create');
  assert.equal(searchCommands(catalog, 'create workout split')[0].destination.command, 'split');
  assert.equal(searchCommands(catalog, 'birthday', 'Actions')[0].destination.command, 'setup');
  assert.equal(state.entries.length, 0);
  assert.equal(state.trackers.length, 0);
});

const {
  countdownProgress,
  countdownYear,
  countdownYears,
  countdownError,
  resolveCountdown,
  pinCountdown,
  removeGoalWithCountdowns,
} = require(path.join(root, 'data/countdowns.js'));
const countdownFixture = () => ({
  id: 'test-countdown',
  title: 'Training block',
  source: 'custom',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  current: 4,
  target: 12,
  unit: 'sessions',
  pins: [{ target: 'overview', position: 'top' }],
});
test('countdowns distinguish elapsed dates from target progress and handle boundaries', () => {
  const start = '2026-12-01',
    end = '2026-12-31';
  assert.equal(countdownProgress(start, end, '2026-11-30').elapsed, 0);
  assert.equal(countdownProgress(start, end, start).elapsed, 0);
  assert.equal(countdownProgress(start, end, '2026-12-24').daysLeft, 7);
  assert.equal(countdownProgress(start, end, '2027-01-01').fraction, 1);
  assert.equal(countdownProgress(start, end, '2027-01-01').daysLeft, 0);
  assert.equal(countdownProgress(start, start, start).total, 1);
  assert.equal(countdownProgress('2024-03-09', '2024-03-11', '2024-03-10').elapsed, 1);
  assert.ok(countdownError({ ...countdownFixture(), endDate: '2026-02-30' }));
  assert.ok(countdownError({ ...countdownFixture(), target: -1 }));
});
test('scrollable countdown years cover leap dates and bound the visible dots', () => {
  assert.deepEqual(countdownYears('2023-12-31', '2025-01-01'), [2023, 2024, 2025]);
  const year = countdownYear(2024, '2024-02-29', '2024-03-01', '2024-03-01');
  assert.equal(year.length, 366);
  assert.equal(year.find((d) => d.date === '2024-02-29').status, 'elapsed');
  assert.equal(year.find((d) => d.date === '2024-03-01').status, 'today');
  assert.equal(year.find((d) => d.date === '2024-03-02').status, 'outside');
});
test('countdown placements and linked progress survive backup and unlink on goal removal', () => {
  let state = createEmptyState();
  state.goals = [
    {
      id: 'goal',
      title: 'Training',
      space: 'fitness',
      startDate: '2026-12-01',
      deadline: '2026-12-31T12:00:00.000Z',
      current: 8,
      target: 12,
      unit: 'sessions',
    },
  ];
  state.countdowns = [{ ...countdownFixture(), source: 'goal', goalId: 'goal' }];
  assert.equal(resolveCountdown(state.countdowns[0], state).current, 8);
  state = pinCountdown(state, 'test-countdown', 'fitness', 'bottom');
  state = pinCountdown(state, 'test-countdown', 'overview', 'bottom');
  assert.equal(state.countdowns[0].pins.length, 2);
  assert.deepEqual(parseBackup(JSON.stringify(state)), state);
  const removed = removeGoalWithCountdowns(state, 'goal');
  assert.equal(removed.countdowns[0].source, 'custom');
  assert.equal(removed.countdowns[0].current, 8);
  assert.equal(removed.countdowns[0].goalId, undefined);
  assert.equal(state.goals.length, 1);
  assert.ok(validateState(removed));
});
test('countdown migration is empty and rejects malformed placements without replacing records', () => {
  const old = createEmptyState();
  delete old.countdowns;
  assert.deepEqual(parseBackup(JSON.stringify(old)).countdowns, []);
  const state = createState();
  state.countdowns = [countdownFixture()];
  for (const mutate of [
    (c) => c.pins.push(c.pins[0]),
    (c) => (c.pins[0].target = '/bad-path'),
    (c) => (c.pins[0].position = 'middle'),
    (c) => (c.source = 'unknown'),
    (c) => (c.startDate = '2027-01-01'),
    (c) => (c.target = Infinity),
  ]) {
    const next = structuredClone(state);
    mutate(next.countdowns[0]);
    assert.throws(() => parseBackup(JSON.stringify(next)));
  }
});

test('command titles outrank incidental record and navigation keywords', () => {
  const catalog = commandCatalog(createState());
  assert.equal(searchCommands(catalog, 'log moment')[0].destination.log, 'activity');
  assert.equal(searchCommands(catalog, 'log game')[0].destination.log, 'game');
});
test('reordering countdowns affects only the chosen page', () => {
  const { moveCountdown, pageCountdowns } = require(path.join(root, 'data/countdowns.js'));
  let state = createEmptyState();
  state.countdowns = ['a', 'b'].map((id) => ({
    ...countdownFixture(),
    id,
    pins: [
      { target: 'overview', position: 'top' },
      { target: 'fitness', position: 'top' },
    ],
  }));
  const next = moveCountdown(state, 'b', 'overview', -1);
  assert.deepEqual(
    pageCountdowns(next, 'overview').map((c) => c.id),
    ['b', 'a'],
  );
  assert.deepEqual(
    pageCountdowns(next, 'fitness').map((c) => c.id),
    ['a', 'b'],
  );
  assert.ok(validateState(next));
});

const { MUSCLE_TARGETS, targetsMuscle, muscleNames } = require(path.join(root, 'data/muscles.js'));
test('bundled anatomy has valid mesh buffers, all 32 muscle targets, and exercise associations', () => {
  const meshes = JSON.parse(
    fs.readFileSync(new URL('../assets/anatomy/model.json', import.meta.url)),
  );
  const manifest = JSON.parse(
    fs.readFileSync(new URL('../assets/anatomy/manifest.json', import.meta.url)),
  );
  const { EXERCISES } = require(path.join(root, 'data/catalog.js'));
  const ids = new Set(MUSCLE_TARGETS.map((m) => m.id));
  assert.equal(ids.size, 32);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.ok(manifest.triangles < 550000);
  assert.ok(meshes.length <= 40);
  for (const mesh of meshes) {
    const vertices = Buffer.from(mesh.vertices, 'base64');
    const indices = Buffer.from(mesh.indices, 'base64');
    assert.equal(vertices.length % 12, 0);
    assert.equal(indices.length, mesh.count * 2);
    assert.equal(mesh.count % 3, 0);
    for (let i = 0; i < indices.length; i += 2)
      assert.ok(indices.readUInt16LE(i) < vertices.length / 12, mesh.target || mesh.kind);
    if (mesh.target) assert.ok(ids.has(mesh.target));
  }
  for (const m of MUSCLE_TARGETS) {
    assert.ok(
      meshes.some((mesh) => mesh.target === m.id),
      m.name,
    );
    assert.ok(
      EXERCISES.some((e) => targetsMuscle(e, m.id)),
      m.name,
    );
  }
  for (const e of EXERCISES) {
    assert.ok(ids.has(e.primaryMuscleId), e.name);
    assert.ok(
      e.secondaryMuscleIds.every((id) => ids.has(id) && id !== e.primaryMuscleId),
      e.name,
    );
  }
});
test('anatomy turns to the selected muscle and uses the shortest rotation', () => {
  const { anatomyCamera, standardCamera, shortestAngle } = require(
    path.join(root, 'lib/anatomy-camera.js'),
  );
  assert.equal(anatomyCamera('lateral-deltoid').view, 'side');
  assert.equal(anatomyCamera('lateral-deltoid').angle, 90);
  assert.equal(anatomyCamera('posterior-deltoid').view, 'back');
  assert.equal(anatomyCamera('latissimus-dorsi').angle, 180);
  assert.equal(anatomyCamera('pec-major').view, 'front');
  assert.ok(anatomyCamera('tibialis-anterior').center < anatomyCamera('pec-major').center);
  assert.equal(standardCamera('back').angle, 180);
  assert.equal(shortestAngle(350, 10), 370);
  assert.equal(shortestAngle(10, 350), -10);
});
test('gym names find exercises indexed by their anatomical targets', () => {
  const { searchExercises } = require(path.join(root, 'data/fitness.js'));
  const { EXERCISES } = require(path.join(root, 'data/catalog.js'));
  for (const [gymName, anatomy] of [
    ['Lats', 'Latissimus dorsi'],
    ['Side delts', 'Lateral deltoid'],
    ['Rear delts', 'Posterior deltoid'],
    ['Traps', 'Trapezius'],
  ]) {
    const expected = searchExercises(EXERCISES, anatomy)
      .map((e) => e.id)
      .sort();
    assert.ok(expected.length, anatomy);
    const matches = new Set(searchExercises(EXERCISES, gymName).map((e) => e.id));
    // Common names may additionally match older free-text muscle tags.
    for (const id of expected) assert.ok(matches.has(id), `${gymName}: missing ${id}`);
  }
});
test('specific muscle search, custom targeting, and backups preserve historical exercises', () => {
  const { searchExercises, exerciseLibrary } = require(path.join(root, 'data/fitness.js'));
  const s = createState();
  const originalHistory = JSON.stringify(s.workouts);
  s.customExercises = [
    {
      id: 'my-lat-variation',
      name: 'My assisted pull',
      muscle: 'Back',
      secondary: '',
      equipment: 'Band',
      cue: '',
      tracking: 'bodyweight',
      primaryMuscleId: 'latissimus-dorsi',
      secondaryMuscleIds: ['biceps-brachii'],
    },
  ];
  assert.equal(validateState(s), true);
  const restored = parseBackup(JSON.stringify(s));
  const custom = restored.customExercises[0];
  assert.equal(targetsMuscle(custom, 'latissimus-dorsi'), true);
  assert.equal(targetsMuscle(custom, 'biceps-brachii'), true);
  assert.equal(targetsMuscle(custom, 'pec-major'), false);
  assert.match(muscleNames(custom), /Lats \(Latissimus dorsi\)/);
  assert.ok(searchExercises(exerciseLibrary(restored), 'Lats').some((e) => e.id === custom.id));
  assert.ok(
    searchExercises(exerciseLibrary(restored), 'latissimus dorsi').some((e) => e.id === custom.id),
  );
  assert.equal(JSON.stringify(restored.workouts), originalHistory);
  for (const mutate of [
    (e) => (e.primaryMuscleId = 'unknown-muscle'),
    (e) => (e.secondaryMuscleIds = ['not-real']),
    (e) => (e.secondaryMuscleIds = ['biceps-brachii', 'biceps-brachii']),
  ]) {
    const invalid = structuredClone(s);
    mutate(invalid.customExercises[0]);
    assert.equal(validateState(invalid), false);
  }
  // Old backups with broad free-text muscle names still load unchanged.
  delete custom.primaryMuscleId;
  delete custom.secondaryMuscleIds;
  assert.equal(validateState(restored), true);
});

const {
  defaultGuilt,
  guiltStats,
  guiltBoard,
  guiltRoast,
  guiltWindow,
  rivalError,
  saveRival,
} = require(path.join(root, 'data/guilt.js'));
const rivalFixture = (patch = {}) => ({
  id: 'rival-1',
  name: 'Alex',
  metric: 'workouts',
  value: 4,
  startDate: '2026-12-19',
  endDate: '2026-12-25',
  ...patch,
});
test('Hall totals deduplicate gym timeline receipts, ignore unfinished and future work, and count custom activities', () => {
  const s = createState(false);
  const at = '2026-12-24T12:00:00';
  s.workouts = [
    {
      id: 'done',
      title: 'Gym',
      at,
      endedAt: '2026-12-24T13:00:00',
      sets: [{ id: 'set', exerciseId: 'bench', weight: 10, reps: 5, done: true }],
    },
    { id: 'active', title: 'Active', at, sets: [] },
  ];
  s.entries = [
    {
      id: 'receipt',
      title: 'Gym',
      kind: 'workout',
      at,
      space: 'fitness',
      values: { workoutId: 'done' },
    },
    {
      id: 'duplicate',
      title: 'Gym',
      kind: 'workout',
      at,
      space: 'fitness',
      values: { workoutId: 'done' },
    },
    {
      id: 'invalid-active',
      title: 'Active',
      kind: 'workout',
      at,
      space: 'fitness',
      values: { workoutId: 'active' },
    },
    { id: 'focus1', title: 'Deep work', kind: 'activity', at, space: 'work', duration: 1200 },
    { id: 'focus2', title: 'Study', kind: 'activity', at, space: 'learning', duration: 600 },
    { id: 'sleep', title: 'Sleep', kind: 'sleep', at, space: 'health', duration: 28800 },
    {
      id: 'sport',
      title: 'Cricket',
      kind: 'custom',
      trackerId: 'sport-cricket',
      at,
      space: 'fitness',
      duration: 3600,
    },
    {
      id: 'future',
      title: 'Future',
      kind: 'activity',
      at: '2026-12-26T12:00:00',
      space: 'work',
      duration: 7200,
    },
    {
      id: 'prior',
      title: 'Previous',
      kind: 'activity',
      at: '2026-12-18T12:00:00',
      space: 'work',
      duration: 300,
    },
  ];
  const stats = guiltStats(s, '2026-12-25', '2026-12-25');
  const metric = (id) => stats.metrics.find((m) => m.id === id);
  assert.equal(metric('workouts').current, 1);
  assert.equal(metric('focus').current, 30);
  assert.equal(metric('focus').previous, 5);
  assert.equal(metric('movement').current, 1);
  assert.equal(metric('tracker:sport-cricket').current, 1);
  assert.equal(metric('consistency').current, 0);
  assert.equal(
    metric('focus').days.reduce((sum, d) => sum + d.value, 0),
    30,
  );
});
test('Hall compares exact date windows, ranks ties fairly, and never invents competitors', () => {
  let s = createState(false);
  let stats = guiltStats(s, '2026-12-25', '2026-12-25');
  assert.equal(guiltBoard(s, stats, stats.metrics[0]).length, 1);
  s = saveRival(s, rivalFixture());
  s = saveRival(s, rivalFixture({ id: 'rival-2', name: 'Sam', value: 4 }));
  s = saveRival(
    s,
    rivalFixture({
      id: 'old',
      name: 'Old result',
      startDate: '2026-12-12',
      endDate: '2026-12-18',
      value: 20,
    }),
  );
  s = saveRival(
    s,
    rivalFixture({ id: 'other', name: 'Other metric', metric: 'focus', value: 120 }),
  );
  let board = guiltBoard(s, stats, stats.metrics[0]);
  assert.deepEqual(
    board.map((r) => r.rank),
    [1, 1, 3],
  );
  assert.equal(board.find((r) => r.source === 'self').value, 0);
  assert.equal(board.filter((r) => r.source === 'manual').length, 2);
  assert.ok(!board.some((r) => r.name === 'Old result'));
  const tiedMetric = { ...stats.metrics[0], current: 4 };
  assert.deepEqual(
    guiltBoard(s, stats, tiedMetric).map((r) => r.rank),
    [1, 1, 1],
  );
  assert.match(guiltRoast(stats.metrics[0], board, 'brutal').body, /fucking/);
  assert.doesNotMatch(guiltRoast(stats.metrics[0], board, 'dry').body, /fuck|bullshit|bastard/);
  assert.equal(guiltRoast(stats.metrics[0], board, 'off').title, 'The numbers are in.');
  assert.match(
    guiltRoast(
      { ...tiedMetric, current: 6 },
      guiltBoard(s, stats, { ...tiedMetric, current: 6 }),
      'brutal',
    ).body,
    /ahead/,
  );
});
test('Hall handles leap days and completed dots without awarding empty or future days', () => {
  assert.deepEqual(guiltWindow('2024-03-03'), {
    start: '2024-02-26',
    end: '2024-03-03',
    previousStart: '2024-02-19',
    previousEnd: '2024-02-25',
  });
  const s = createState(false);
  s.calendarDays = [
    { date: '2024-02-29', includeHabits: false, goals: [{ id: 'g', title: 'Done', done: true }] },
    {
      date: '2024-03-02',
      includeHabits: false,
      goals: [{ id: 'future', title: 'Future', done: true }],
    },
  ];
  const stats = guiltStats(s, '2024-03-03', '2024-03-01');
  assert.equal(stats.metrics.find((m) => m.id === 'consistency').current, 1);
});
test('Rival results validate, update duplicates, migrate and survive backups without changing private logs', () => {
  let s = createState(false);
  const before = JSON.stringify(s.entries);
  s = saveRival(s, rivalFixture());
  s = saveRival(s, rivalFixture({ id: 'new-id', name: ' alex ', value: 5 }));
  assert.equal(s.guilt.rivals.length, 1);
  assert.equal(s.guilt.rivals[0].id, 'rival-1');
  assert.equal(s.guilt.rivals[0].value, 5);
  s = saveRival(s, rivalFixture({ id: 'sam', name: 'Sam' }));
  s = saveRival(s, rivalFixture({ id: 'sam', name: 'Alex', value: 6 }));
  assert.equal(s.guilt.rivals.length, 1);
  assert.equal(JSON.stringify(s.entries), before);
  assert.ok(validateState(s));
  assert.deepEqual(parseBackup(JSON.stringify(s)).guilt, s.guilt);
  const old = createState(false);
  delete old.guilt;
  assert.deepEqual(parseBackup(JSON.stringify(old)).guilt, defaultGuilt());
  for (const patch of [
    { name: '' },
    { name: 'YOU' },
    { id: 'self' },
    { value: -1 },
    { value: 1.5 },
    { metric: 'unknown' },
    { metric: 'movement', value: 8 },
    { metric: 'focus', value: 10081 },
    { endDate: '2026-02-30' },
    { startDate: '2026-12-18' },
  ]) {
    assert.ok(rivalError(rivalFixture(patch)));
    const invalid = createState(false);
    invalid.guilt.rivals = [rivalFixture(patch)];
    assert.throws(() => parseBackup(JSON.stringify(invalid)));
  }
  const invalid = createState(false);
  invalid.guilt.tone = 'unknown';
  assert.throws(() => parseBackup(JSON.stringify(invalid)));
  assert.equal(commandCatalog(s).find((c) => c.id === 'page:guilt').destination.path, '/guilt');
  assert.equal(commandCatalog(s).find((c) => c.id === 'action:rival').destination.command, 'rival');
});

const { moneyMonth, moneyAmount, monthlyBudgetError } = require(path.join(root, 'data/money.js'));
test('money months use local calendar boundaries, preserve cents, and exclude other logs', () => {
  const entry = (id, kind, year, month, day, amount, category) => ({
    id,
    kind,
    space: 'money',
    title: id,
    at: new Date(year, month, day, 12).toISOString(),
    amount,
    category,
  });
  const entries = [
    entry('previous', 'expense', 2025, 11, 31, 999, 'Other'),
    entry('salary', 'income', 2026, 0, 1, 1000.25, 'Salary'),
    entry('coffee', 'expense', 2026, 0, 12, 0.1, 'Food & drink'),
    entry('snack', 'expense', 2026, 0, 12, 0.2, 'Food & drink'),
    entry('rent', 'expense', 2026, 0, 31, 1200.5, 'Home'),
    entry('next', 'expense', 2026, 1, 1, 999, 'Other'),
    entry('water', 'water', 2026, 0, 12, 500),
  ];
  const original = JSON.stringify(entries);
  const result = moneyMonth(entries, '2026-01-15');
  assert.equal(result.income, 1000.25);
  assert.equal(result.spent, 1200.8);
  assert.equal(result.net, -200.55);
  assert.equal(result.days.length, 31);
  assert.equal(result.days[11].amount, 0.3);
  assert.deepEqual(result.categories, [
    { name: 'Home', amount: 1200.5 },
    { name: 'Food & drink', amount: 0.3 },
  ]);
  assert.equal(result.transactions[0].id, 'rent');
  assert.equal(result.transactions.at(-1).id, 'salary');
  assert.equal(moneyMonth(entries, '2026-01-15', -1).spent, 999);
  assert.equal(JSON.stringify(entries), original);
});
test('money summaries handle leap years, empty months, and uncategorized expenses', () => {
  const entry = {
    id: 'leap',
    kind: 'expense',
    space: 'money',
    title: 'Leap day',
    at: new Date(2024, 1, 29, 23, 59).toISOString(),
    amount: 12.75,
    category: ' ',
  };
  const feb = moneyMonth([entry], '2024-03-31', -1);
  assert.equal(feb.days.length, 29);
  assert.equal(feb.days[28].amount, 12.75);
  assert.deepEqual(feb.categories, [{ name: 'Other', amount: 12.75 }]);
  const empty = moneyMonth([entry], '2024-03-31');
  assert.equal(empty.net, 0);
  assert.deepEqual(empty.categories, []);
  assert.deepEqual(empty.transactions, []);
  assert.equal(moneyMonth([], '2025-02-28').days.length, 28);
});
test('Money keeps fractional currency amounts visible and validates its budget editor', () => {
  assert.equal(moneyAmount(12.5, 'USD'), '$12.50');
  assert.equal(moneyAmount(-0.3, 'EUR'), '-€0.30');
  assert.equal(moneyAmount(0, 'INR'), '₹0');
  for (const value of ['0', '500', '100.25', ' 250.5 '])
    assert.equal(monthlyBudgetError(value), '');
  for (const value of ['', ' ', '-1', 'Infinity', '1e6', '1.234', '12,000'])
    assert.ok(monthlyBudgetError(value));
});

test('continuous life dots cover every date exactly once and exclude the horizon date', () => {
  const horizon = { birthDate: '2000-02-29', lifespanYears: 88, configuredOn: '2026-12-25' };
  for (const today of [
    '2000-02-28',
    '2000-02-29',
    '2000-03-01',
    '2024-03-10',
    '2088-02-29',
    '2090-01-01',
  ]) {
    const range = lifeClock.lifeDotRange(horizon, today);
    assert.equal(range.lived + range.remaining + Number(range.todayIndex >= 0), range.totalDays);
    assert.ok(range.lived >= 0 && range.remaining >= 0);
    const yearly = Array.from({ length: 89 }, (_, i) =>
      lifeClock.lifeYear(horizon, 2000 + i, today),
    )
      .flat(2)
      .filter((day) => day.status !== 'outside');
    assert.equal(range.totalDays, yearly.length);
    assert.equal(range.lived, yearly.filter((day) => day.status === 'lived').length);
    assert.equal(range.remaining, yearly.filter((day) => day.status === 'remaining').length);
    assert.equal(
      range.todayIndex,
      yearly.findIndex((day) => day.status === 'today'),
    );
  }
});
test("What's left keeps existing routes, pins, and older search terms working", () => {
  const s = createState(false);
  const nav = require(path.join(root, 'data/navigation.js'));
  const commands = require(path.join(root, 'data/commands.js'));
  assert.equal(nav.describePin({ target: 'days-left' }, []).label, "What's left");
  assert.equal(
    nav.describePin({ target: 'days-left', label: 'My horizon' }, []).label,
    'My horizon',
  );
  const catalog = commands.commandCatalog(s);
  for (const query of ["what's left", 'whats left', 'days left', 'time left']) {
    assert.equal(commands.searchCommands(catalog, query)[0].destination.path, '/days-left');
  }
  const yearly = commands.searchCommands(catalog, 'Open yearly life view')[0];
  assert.equal(yearly.destination.path, '/days-left');
  assert.equal(yearly.destination.command, 'yearly');
});

const { privateState, routeLocks, validLocks } = require(path.join(root, 'data/privacy.js'));
const { planReminders, defaultDevicePreferences, parseDevicePreferences } = require(
  path.join(root, 'data/reminders.js'),
);
const { recapCard, momentCard, shareableEntries } = require(path.join(root, 'data/recap.js'));
const { recapSvg } = require(path.join(root, 'lib/recap-art.js'));
const { widgetCards } = require(path.join(root, 'data/widgets.js'));
const remindersOn = { ...defaultDevicePreferences, notifications: true };
const reminderNow = new Date('2026-12-25T10:00:00').getTime();

test('deadline notifications are grouped, bounded, silent in content, and never replayed', () => {
  const s = createEmptyState();
  s.goals = Array.from({ length: 80 }, (_, i) => ({
    id: `deadline-${i}`,
    title: `Private goal ${i}`,
    space: 'personal',
    current: 0,
    target: 1,
    unit: 'task',
    deadline: '2026-12-26',
  }));
  const plan = planReminders(s, remindersOn, reminderNow);
  assert.equal(plan.length, 1);
  assert.equal(plan[0].items.length, 80);
  assert.equal(new Date(plan[0].at).getHours(), 18);
  assert.equal(plan[0].path, '/notifications');
  assert.ok(!plan[0].body.includes('Private goal'));
  assert.equal(planReminders(s, remindersOn, new Date('2026-12-25T18:01:00').getTime()).length, 0);
  assert.equal(planReminders(s, remindersOn, new Date('2026-12-26T10:00:00').getTime()).length, 0);
  assert.equal(planReminders(s, defaultDevicePreferences, reminderNow).length, 0);
});
test('completed goals, linked countdown duplicates, life horizons, and distant deadlines do not nag', () => {
  const s = createEmptyState();
  s.goals = [
    {
      id: 'done',
      title: 'Done',
      space: 'personal',
      current: 1,
      target: 1,
      unit: 'task',
      deadline: '2026-12-26',
    },
    {
      id: 'later',
      title: 'Later',
      space: 'personal',
      current: 0,
      target: 1,
      unit: 'task',
      deadline: '2027-06-26',
    },
  ];
  s.countdowns = [
    {
      id: 'life',
      title: 'Life',
      source: 'life',
      startDate: '2026-01-01',
      endDate: '2026-12-26',
      current: 0,
      target: 0,
      unit: '',
      pins: [],
    },
    {
      id: 'goal',
      title: 'Linked',
      source: 'goal',
      goalId: 'done',
      startDate: '2026-01-01',
      endDate: '2026-12-26',
      current: 0,
      target: 1,
      unit: 'task',
      pins: [],
    },
  ];
  assert.deepEqual(planReminders(s, remindersOn, reminderNow), []);
  s.countdowns.push({ ...s.countdowns[0], id: 'trip', title: 'Trip', source: 'custom' });
  assert.deepEqual(planReminders(s, remindersOn, reminderNow)[0].items, ['Trip']);
});
test('timer reminders follow remaining time, cancel on pause or finish, and ignore abandoned rest timers', () => {
  const s = createEmptyState();
  s.timer = {
    title: 'Private session',
    space: 'work',
    startedAt: reminderNow,
    accumulated: 300,
    paused: false,
    targetMinutes: 25,
  };
  let plan = planReminders(s, remindersOn, reminderNow);
  assert.equal(plan[0].at, reminderNow + 20 * 60000);
  assert.ok(!plan[0].body.includes('Private session'));
  s.timer.paused = true;
  assert.equal(planReminders(s, remindersOn, reminderNow).length, 0);
  s.timer.paused = false;
  assert.equal(planReminders(s, remindersOn, reminderNow + 21 * 60000).length, 0);
  s.timer = null;
  s.activeWorkoutId = 'w';
  plan = planReminders(s, { ...remindersOn, rest: true }, reminderNow, {
    workoutId: 'w',
    until: reminderNow + 90000,
  });
  assert.equal(plan[0].kind, 'rest');
  assert.equal(
    planReminders(s, { ...remindersOn, rest: true }, reminderNow, {
      workoutId: 'old',
      until: reminderNow + 90000,
    }).length,
    0,
  );
});
test('device preferences are opt-in and reject corrupt stored booleans', () => {
  assert.equal(parseDevicePreferences(null).notifications, false);
  assert.equal(parseDevicePreferences(null).widgets, false);
  assert.equal(parseDevicePreferences('{"timers":false}').deadlines, true);
  assert.throws(() => parseDevicePreferences('{"notifications":"yes"}'));
});
test('private section projections remove records, summaries, linked goals, and conversations without mutation', () => {
  const s = createEmptyState();
  s.entries = [
    {
      id: 'secret',
      kind: 'expense',
      title: 'Private purchase',
      space: 'money',
      at: '2026-12-25T09:00:00',
      amount: 999,
    },
    {
      id: 'public',
      kind: 'activity',
      title: 'Walk',
      space: 'personal',
      at: '2026-12-25T09:00:00',
      duration: 300,
    },
  ];
  s.profile.monthlyBudget = 5000;
  s.goals = [
    {
      id: 'savings',
      title: 'Secret savings goal',
      space: 'money',
      current: 0,
      target: 100,
      unit: 'rupees',
      deadline: '2026-12-26',
    },
  ];
  s.countdowns = [
    {
      id: 'linked',
      title: 'Secret savings goal',
      source: 'goal',
      goalId: 'savings',
      startDate: '2026-01-01',
      endDate: '2026-12-26',
      current: 0,
      target: 100,
      unit: 'rupees',
      pins: [],
    },
  ];
  s.messages = [{ id: 'chat', role: 'assistant', text: 'Your private purchase was 999.' }];
  const before = JSON.stringify(s);
  const visible = privateState(s, ['money']);
  assert.deepEqual(
    visible.entries.map((e) => e.id),
    ['public'],
  );
  assert.equal(visible.profile.monthlyBudget, 0);
  assert.equal(visible.goals.length, 0);
  assert.equal(visible.countdowns.length, 0);
  assert.equal(visible.messages.length, 0);
  assert.equal(searchCommands(commandCatalog(visible), 'private purchase').length, 0);
  assert.equal(JSON.stringify(s), before);
  assert.equal(privateState(s, []), s);
});
test('biometric lock rules cover direct routes, trackers, and sensitive settings; invalid settings fail closed', () => {
  const locks = ['money', 'tracker:my/id'];
  assert.equal(validLocks(locks), true);
  assert.equal(validLocks(['money', 'money']), false);
  assert.equal(validLocks(['unknown']), false);
  assert.deepEqual(routeLocks('/money?command=edit', locks), ['money']);
  assert.deepEqual(routeLocks('/tracker/my%2Fid', locks), ['tracker:my/id']);
  assert.deepEqual(routeLocks('/settings', locks), locks);
  assert.deepEqual(routeLocks('/tracker/%ZZ', locks), locks);
  assert.deepEqual(routeLocks('/calendar', locks), []);
});
test('habit and workout locks also redact calendar snapshots and active sessions', () => {
  const s = createState();
  s.calendarDays = [
    {
      date: '2026-12-25',
      includeHabits: true,
      goals: [],
      habits: [{ id: 'secret', title: 'Private habit', target: 'daily', done: true }],
    },
  ];
  s.timer = {
    title: 'Secret focus',
    space: 'work',
    startedAt: reminderNow,
    accumulated: 0,
    targetMinutes: 25,
    paused: false,
  };
  const hidden = privateState(s, ['habits', 'fitness', 'focus']);
  assert.equal(hidden.habits.length, 0);
  assert.deepEqual(hidden.calendarDays[0].habits, []);
  assert.equal(hidden.workouts.length, 0);
  assert.equal(hidden.timer, null);
});
test('recaps deduplicate workout receipts and exclude unfinished, future, and private records', () => {
  const s = createEmptyState();
  s.workouts = [
    {
      id: 'workout',
      title: 'Training',
      at: '2026-12-25T08:00:00',
      endedAt: '2026-12-25T09:00:00',
      sets: [
        {
          id: 'set',
          exerciseId: 'push-up',
          weight: 0,
          reps: 10,
          done: true,
          tracking: 'bodyweight',
        },
      ],
    },
  ];
  s.entries = [
    {
      id: 'receipt',
      title: 'Training',
      kind: 'workout',
      space: 'fitness',
      at: '2026-12-25T08:00:00',
      duration: 3600,
      values: { workoutId: 'workout' },
    },
    {
      id: 'focus',
      title: 'Study',
      kind: 'activity',
      space: 'work',
      at: '2026-12-24T09:00:00',
      duration: 1800,
    },
    {
      id: 'secret',
      title: 'Secret money',
      kind: 'expense',
      space: 'money',
      at: '2026-12-25T09:00:00',
      amount: 1000,
    },
    {
      id: 'future',
      title: 'Not yet',
      kind: 'activity',
      space: 'personal',
      at: '2026-12-25T12:00:00',
      duration: 1800,
    },
  ];
  const card = recapCard(s, 'Week', reminderNow);
  assert.equal(card.hero, '2');
  assert.equal(card.metrics.find((m) => m.label === 'WORKOUTS').value, '1');
  assert.equal(card.metrics.find((m) => m.label === 'FOCUS').value, '30m');
  assert.deepEqual(
    shareableEntries(s, reminderNow).map((e) => e.id),
    ['receipt', 'focus'],
  );
  s.workouts[0].endedAt = undefined;
  assert.equal(
    shareableEntries(s, reminderNow).some((e) => e.id === 'receipt'),
    false,
  );
});
test('recap cards have real empty states and share images never embed notes or unsafe SVG markup', () => {
  const s = createEmptyState();
  assert.equal(recapCard(s, 'Year', reminderNow).empty, true);
  const entry = {
    id: 'special',
    kind: 'activity',
    space: 'personal',
    title: '<script> & café',
    notes: 'A very private note',
    duration: 900,
    at: '2026-12-25T09:00:00',
  };
  const card = momentCard(entry, s);
  const story = recapSvg(card, 'Signal', 'Story');
  assert.ok(story.includes('height="1920"'));
  assert.ok(story.includes('&lt;SCRIPT&gt;'));
  assert.ok(!story.includes('A very private note'));
  assert.ok(!story.includes('<script>'));
  assert.ok(recapSvg(card, 'Midnight', 'Post').includes('height="1350"'));
});
test('widgets show neutral disabled snapshots and never reveal locked section titles', () => {
  const s = createEmptyState();
  s.goals = [
    {
      id: 'secret',
      title: 'Private milestone',
      space: 'personal',
      current: 0,
      target: 1,
      unit: 'task',
      deadline: '2026-12-26',
    },
  ];
  const locked = ['goals', 'habits', 'focus'];
  const cards = widgetCards(privateState(s, locked), true, locked, '2026-12-25');
  assert.equal(cards[0].value, 'Private');
  assert.equal(cards[1].value, 'Private');
  assert.equal(cards[2].value, 'Private');
  assert.ok(!JSON.stringify(cards).includes('Private milestone'));
  assert.ok(
    widgetCards(s, false, [], '2026-12-25').every(
      (c) => c.value === 'Doc.it' && c.detail === 'Enable widgets in Settings',
    ),
  );
});
test('deadline dates and reminders retain their calendar day across time zones and DST', () => {
  const original = process.env.TZ;
  try {
    for (const zone of ['America/Los_Angeles', 'America/New_York', 'Asia/Kolkata']) {
      process.env.TZ = zone;
      const s = createEmptyState();
      s.goals = [
        {
          id: 'dst',
          title: 'Deadline',
          space: 'personal',
          current: 0,
          target: 1,
          unit: 'task',
          deadline: '2026-03-09',
        },
      ];
      const now = new Date('2026-03-08T10:00:00').getTime();
      const [reminder] = planReminders(s, remindersOn, now);
      assert.equal(dayKey('2026-03-09'), '2026-03-09');
      assert.equal(dayKey(new Date(reminder.at)), '2026-03-08');
      assert.equal(new Date(reminder.at).getHours(), 18);
      assert.equal(widgetCards(s, true, [], '2026-03-08')[2].value, '1 day');
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});
test('in-app deadlines remain visible after delivery without scheduling another alert', () => {
  const s = createEmptyState();
  s.goals = [
    {
      id: 'soon',
      title: 'Tomorrow',
      space: 'personal',
      current: 0,
      target: 1,
      unit: 'task',
      deadline: '2026-12-26',
    },
  ];
  const afterDelivery = new Date('2026-12-25T19:00:00').getTime();
  assert.equal(planReminders(s, remindersOn, afterDelivery).length, 0);
  assert.equal(planReminders(s, remindersOn, afterDelivery, null, true)[0].dueDay, '2026-12-26');
  assert.equal(
    planReminders(s, remindersOn, new Date('2026-12-27T10:00:00').getTime(), null, true).length,
    0,
  );
});
test('widget snapshots exclude financial and wellbeing milestones even without locks', () => {
  const s = createEmptyState();
  s.goals = ['money', 'health'].map((space) => ({
    id: space,
    title: `Secret ${space}`,
    space,
    current: 0,
    target: 1,
    unit: 'task',
    deadline: '2026-12-26',
  }));
  s.countdowns = [
    {
      id: 'linked',
      title: 'Secret savings',
      source: 'goal',
      goalId: 'money',
      startDate: '2026-01-01',
      endDate: '2026-12-26',
      current: 0,
      target: 1,
      unit: 'task',
      pins: [],
    },
  ];
  assert.ok(!JSON.stringify(widgetCards(s, true, [], '2026-12-25')).includes('Secret'));
  assert.equal(widgetCards(s, true, [], '2026-12-25')[2].value, 'One day.');
});

test('section recaps use completed gym sets and external volume without receipt double counting', () => {
  const s = createEmptyState();
  s.workouts = [
    {
      id: 'w',
      title: 'Mixed workout',
      at: '2025-06-10T08:00:00',
      endedAt: '2025-06-10T09:00:00',
      sets: [
        { id: 'a', exerciseId: 'bench', tracking: 'weighted', done: true, weight: 50, reps: 10 },
        { id: 'b', exerciseId: 'push-up', tracking: 'bodyweight', done: true, weight: 0, reps: 20 },
        {
          id: 'c',
          exerciseId: 'plank-hold',
          tracking: 'timed',
          done: true,
          weight: 80,
          reps: 60,
          seconds: 60,
        },
        { id: 'd', exerciseId: 'bench', tracking: 'weighted', done: false, weight: 100, reps: 10 },
      ],
    },
  ];
  s.entries = [
    {
      id: 'receipt',
      kind: 'workout',
      space: 'fitness',
      title: 'Workout',
      at: '2025-06-10T08:00:00',
      duration: 3600,
      values: { workoutId: 'w' },
    },
    {
      id: 'focus',
      kind: 'activity',
      space: 'work',
      title: 'Study',
      at: '2025-06-11T08:00:00',
      duration: 7200,
    },
  ];
  const gymCard = recapCard(s, 'Year', reminderNow, { section: 'gym', year: 2025 });
  assert.equal(gymCard.hero, '1');
  assert.deepEqual(gymCard.metrics, [
    { value: '3', label: 'SETS COMPLETE' },
    { value: '500', label: 'KG LIFTED' },
    { value: '1h', label: 'TRAINING TIME' },
  ]);
  assert.equal(gymCard.days.filter((d) => d.active).length, 1);
  const focusCard = recapCard(s, 'Year', reminderNow, { section: 'focus', year: 2025 });
  assert.equal(focusCard.hero, '2h');
  assert.equal(focusCard.metrics[0].value, '1');
  assert.equal(
    recapCard(privateState(s, ['fitness']), 'Year', reminderNow, { section: 'gym', year: 2025 })
      .empty,
    true,
  );
});
test('full-year and current-year cards use exact calendar boundaries including leap day and monthly buckets', () => {
  const s = createEmptyState();
  s.habits = [
    {
      id: 'h',
      title: 'Read',
      icon: 'book',
      target: 'daily',
      createdAt: '2024-01-01T00:00:00',
      completions: ['2024-02-29', '2024-03-01', '2024-03-01', '2025-01-01', '2026-12-31'],
    },
  ];
  const leap = recapCard(s, 'Year', reminderNow, { section: 'habits', year: 2024 });
  assert.equal(leap.days.length, 366);
  assert.equal(leap.hero, '2');
  assert.equal(leap.bars[1], 1);
  assert.equal(leap.bars[2], 1);
  assert.equal(leap.metrics.find((m) => m.label === 'BEST RUN').value, '2d');
  const current = recapCard(s, 'Year', reminderNow, { section: 'habits' });
  assert.equal(current.days.at(-1).date, '2026-12-25');
  assert.equal(current.hero, '0');
  const { recapYears } = require(path.join(root, 'data/recap.js'));
  assert.deepEqual(recapYears(s, reminderNow), [2026, 2025, 2024]);
});
test('tracker, games, and calendar cards use their own records and earned completions', () => {
  const s = createEmptyState();
  s.trackers = [
    {
      id: 'run',
      name: 'Running',
      category: 'activity',
      description: '',
      icon: 'running',
      fields: [],
    },
  ];
  s.entries = [
    {
      id: 'r',
      kind: 'custom',
      space: 'fitness',
      trackerId: 'run',
      title: 'Run',
      at: '2026-12-24T08:00:00',
      duration: 1800,
    },
    {
      id: 'g',
      kind: 'game',
      space: 'gaming',
      title: 'Chess',
      at: '2026-12-24T09:00:00',
      duration: 900,
      category: 'Win',
    },
    {
      id: 'unranked',
      kind: 'game',
      space: 'gaming',
      title: 'Chess',
      at: '2026-12-24T10:00:00',
      duration: 900,
    },
  ];
  s.calendarDays = [
    { date: '2026-12-23', includeHabits: false, goals: [{ id: 'a', title: 'Done', done: true }] },
    {
      date: '2026-12-24',
      includeHabits: false,
      goals: [{ id: 'b', title: 'Not done', done: false }],
    },
    {
      date: '2026-12-26',
      includeHabits: false,
      goals: [{ id: 'future', title: 'Later', done: true }],
    },
  ];
  const tracker = recapCard(s, 'Week', reminderNow, { section: 'tracker:run' });
  assert.equal(tracker.hero, '1');
  assert.equal(tracker.metrics[0].value, '30m');
  assert.equal(tracker.sectionLabel, 'Running');
  const games = recapCard(s, 'Week', reminderNow, { section: 'gaming' });
  assert.equal(games.hero, '2');
  assert.equal(games.metrics.find((m) => m.label === 'WIN RATE').value, '100%');
  const calendar = recapCard(s, 'Week', reminderNow, { section: 'calendar' });
  assert.equal(calendar.hero, '1');
  assert.equal(calendar.metrics.find((m) => m.label === 'COMPLETION').value, '50%');
});
test('personalized artwork escapes text and exports only selected supporting stats', () => {
  const card = recapCard(createEmptyState(), 'Year', reminderNow, { section: 'gym', year: 2025 });
  const svg = recapSvg(card, 'Midnight', 'Post', true, {
    name: '<Alex & Co>',
    headline: '<script>Show up</script>',
    caption: 'Mine & yours',
    metricLabels: ['TRAINING TIME'],
  });
  assert.ok(svg.includes('&lt;ALEX &amp; CO&gt;'));
  assert.ok(svg.includes('Mine &amp; yours'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('TRAINING TIME'));
  assert.ok(!svg.includes('SETS COMPLETE'));
  assert.ok(!svg.includes('KG LIFTED'));
  assert.ok(svg.includes('365 ACTIVE'));
});
