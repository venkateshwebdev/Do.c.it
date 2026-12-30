// Design-only fixtures. This script never reads or writes an app database.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docit-card-preview-'));
const output = path.resolve('docs/audit/2026-12-25-year-cards');
try {
  for (const folder of ['data', 'lib']) {
    fs.mkdirSync(path.join(root, folder), { recursive: true });
    for (const file of fs.readdirSync(`src/${folder}`).filter((f) => f.endsWith('.ts'))) {
      fs.writeFileSync(
        path.join(root, folder, file.replace(/\.ts$/, '.js')),
        ts.transpileModule(fs.readFileSync(`src/${folder}/${file}`, 'utf8'), {
          compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText,
      );
    }
  }
  const require = createRequire(import.meta.url);
  const { createState } = require(path.join(root, 'data/seed.js'));
  const { recapCard } = require(path.join(root, 'data/recap.js'));
  const { recapSvg } = require(path.join(root, 'lib/recap-art.js'));
  const { dayKey } = require(path.join(root, 'lib/format.js'));
  const state = createState();
  const dates = [];
  for (let d = new Date(2025, 0, 1, 12); d.getFullYear() === 2025; d.setDate(d.getDate() + 1))
    dates.push(dayKey(d));
  state.habits = ['Read', 'Stretch', 'Walk', 'Plan tomorrow'].map((title, i) => ({
    id: `habit-${i}`,
    title,
    icon: 'check',
    target: 'daily',
    completions: [...dates],
    createdAt: '2025-01-01T06:00:00',
  }));
  state.trackers = [
    {
      id: 'running',
      name: 'Running',
      category: 'activity',
      description: '',
      icon: 'running',
      fields: [{ id: 'km', name: 'Distance', type: 'number', unit: 'km' }],
    },
  ];
  for (const [i, day] of dates.entries()) {
    const weekday = new Date(`${day}T12:00:00`).getDay();
    if ([1, 2, 4, 5, 6].includes(weekday)) {
      const id = `gym-${day}`;
      const sets = ['squat', 'bench', 'row', 'rdl'].flatMap((exerciseId, e) =>
        Array.from({ length: 3 }, (_, set) => ({
          id: `${id}-${e}-${set}`,
          exerciseId,
          tracking: 'weighted',
          weight: 40 + e * 5 + Math.floor(i / 28) * 2.5,
          reps: 8,
          done: true,
        })),
      );
      state.workouts.push({
        id,
        title: 'Strength session',
        at: `${day}T07:00:00`,
        endedAt: `${day}T08:00:00`,
        sets,
      });
      state.entries.push({
        id,
        title: 'Strength session',
        at: `${day}T07:00:00`,
        kind: 'workout',
        space: 'fitness',
        duration: 3600,
        values: { workoutId: id },
      });
      state.entries.push({
        id: `focus-${day}`,
        title: 'Deep work',
        kind: 'activity',
        space: 'work',
        at: `${day}T09:00:00`,
        duration: 10800,
      });
    }
    if (weekday === 0)
      state.entries.push({
        id: `game-${day}`,
        title: 'Sunday games',
        kind: 'game',
        space: 'gaming',
        at: `${day}T18:00:00`,
        duration: 5400,
        category: i % 3 ? 'Win' : 'Loss',
      });
    if (weekday === 6)
      state.entries.push({
        id: `run-${day}`,
        title: 'Weekend run',
        kind: 'custom',
        space: 'fitness',
        trackerId: 'running',
        at: `${day}T17:00:00`,
        duration: 3600,
        values: { km: 8 },
      });
  }
  fs.mkdirSync(output, { recursive: true });
  const now = new Date('2026-01-01T12:00:00').getTime();
  const summaries = [];
  for (const [section, theme] of [
    ['all', 'Signal'],
    ['gym', 'Midnight'],
    ['focus', 'Paper'],
    ['habits', 'Signal'],
    ['gaming', 'Midnight'],
    ['activities', 'Paper'],
    ['calendar', 'Midnight'],
    ['tracker:running', 'Paper'],
  ]) {
    const card = recapCard(state, 'Year', now, { section, year: 2025 });
    summaries.push({
      section,
      hero: card.hero,
      unit: card.unit,
      metrics: card.metrics,
      days: card.days.length,
    });
    for (const format of ['Story', 'Post'])
      fs.writeFileSync(
        path.join(output, `${section.replace(':', '-')}-${format.toLowerCase()}.svg`),
        recapSvg(card, theme, format, true, { name: '@alex / example' }),
      );
  }
  fs.writeFileSync(
    path.join(output, 'sample-summary.json'),
    JSON.stringify(
      {
        sample: true,
        description: 'Fictional full-year consistency example. No user data.',
        summaries,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(JSON.stringify(summaries, null, 2));
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
