const listeners = new Set<() => void>();
export function closePrivateOverlays() {
  listeners.forEach((listener) => listener());
}
export function onPrivacyLock(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
