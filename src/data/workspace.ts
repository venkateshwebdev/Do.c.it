import { createState } from './seed';
import { parseBackup } from './validation';
import type { LifeState } from './types';

// One-time reset of the old personal workspace, explicitly requested by its owner.
// Imports use parseBackup directly so intentionally restored backups keep their data.
// BACKEND: retire this local reset before distributing to multiple users.
export function hydrateWorkspace(raw: string): LifeState {
  const stored: unknown = JSON.parse(raw);
  if (
    stored &&
    typeof stored === 'object' &&
    'version' in stored &&
    (stored.version === 1 || stored.version === 2)
  )
    return createState();
  return parseBackup(raw);
}
