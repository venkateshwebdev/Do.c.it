import { TRACKER_TEMPLATES } from './catalog';
import type { Entry, Tracker } from './types';

export function defaultActivities(existing: Tracker[] = []): Tracker[] {
  const trackers = existing.map((t) => ({ ...t }));
  for (const template of TRACKER_TEMPLATES.filter((t) => t.category === 'activity')) {
    const found = trackers.find(
      (t) =>
        t.templateId === template.templateId ||
        t.name.toLowerCase() === template.name.toLowerCase(),
    );
    if (found) {
      found.category = 'activity';
      found.templateId = template.templateId;
    } else {
      let id = `sport-${template.templateId}`;
      while (trackers.some((t) => t.id === id)) id += '-new';
      trackers.push({ ...template, id, fields: template.fields.map((f) => ({ ...f })) });
    }
  }
  return trackers;
}
export function trackerEntry(
  tracker: Tracker,
  values: Record<string, string>,
  notes: string,
): Omit<Entry, 'id'> {
  const parsed: Record<string, string | number> = {};
  for (const f of tracker.fields) {
    const value = values[f.id]?.trim();
    if (!value) {
      if (f.required !== false) throw new Error(`Add a value for ${f.name}.`);
      continue;
    }
    if (f.type === 'number' && (!Number.isFinite(Number(value)) || Number(value) < 0))
      throw new Error(`${f.name} needs a nonnegative number.`);
    parsed[f.id] = f.type === 'number' ? Number(value) : value;
  }
  const activity = tracker.category === 'activity';
  const durationField = tracker.fields.find(
    (f) => f.type === 'number' && ['min', 'minutes'].includes(f.unit.trim().toLowerCase()),
  );
  const minutes = durationField && parsed[durationField.id];
  return {
    kind: 'custom',
    title: tracker.name,
    trackerId: tracker.id,
    space: activity ? 'fitness' : 'personal',
    at: new Date().toISOString(),
    values: parsed,
    ...(activity && typeof minutes === 'number' ? { duration: Math.round(minutes * 60) } : {}),
    notes: notes.trim(),
  };
}
