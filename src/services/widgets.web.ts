import type { LifeState } from '@/data/types';
export function widgetsAvailable() {
  return false;
}
export async function syncWidgets(
  _state: LifeState,
  _enabled: boolean,
  _locks: readonly string[],
) {}
