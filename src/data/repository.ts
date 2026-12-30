import { storage } from './storage';
import type { LifeState } from './types';
import { hydrateWorkspace } from './workspace';
const KEY = 'docit:life:v1';
export interface LifeRepository {
  load(): Promise<LifeState | null>;
  save(state: LifeState): Promise<void>;
}
// BACKEND: implement this contract with an authenticated sync repository. Keep the
// local write first; upload entity mutations with stable IDs and updatedAt timestamps.
// Never put service credentials or AI provider keys in this client application.
export const repository: LifeRepository = {
  async load() {
    const raw = await storage.get(KEY);
    if (!raw) return null;
    const parsed = hydrateWorkspace(raw);
    // Replace the prior personal workspace in place; v3 records persist normally.
    if (JSON.parse(raw).version !== parsed.version) await storage.set(KEY, JSON.stringify(parsed));
    return parsed;
  },
  async save(state) {
    await storage.set(KEY, JSON.stringify(state));
  },
};
