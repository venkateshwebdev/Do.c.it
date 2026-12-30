import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  useSyncExternalStore,
} from 'react';
import { AppState } from 'react-native';
import { createState } from './seed';
import { repository } from './repository';
import type { Entry, LifeState, Space } from './types';
import { dayKey, uid } from '../lib/format';
import { toggleHabitState, startTimerState, pauseTimerState, finishTimerState } from './actions';
type Mutation = (state: LifeState) => LifeState;
type LifeContextValue = {
  state: LifeState;
  today: string;
  ready: boolean;
  error: string | null;
  saving: boolean;
  update: (fn: Mutation) => void;
  addEntry: (entry: Omit<Entry, 'id'>) => void;
  toggleHabit: (id: string, date?: string) => void;
  startTimer: (title: string, space: Space, targetMinutes?: number) => void;
  pauseTimer: () => void;
  finishTimer: () => void;
  toast: string | null;
  notify: (message: string) => void;
};
const LifeContext = createContext<LifeContextValue | null>(null);
const RawLifeContext = createContext<LifeContextValue | null>(null);
export function LifeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LifeState>(() => createState());
  const [today, setToday] = useState(() => dayKey());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const stateRef = useRef(state);
  const pending = useRef(Promise.resolve());
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimeout.current) clearTimeout(toastTimeout.current);
    toastTimeout.current = setTimeout(() => setToast(null), 3500);
  }, []);
  useEffect(() => {
    let mounted = true;
    repository
      .load()
      .then(async (loaded) => {
        const initial = loaded || createState();
        if (!loaded) await repository.save(initial);
        if (mounted) {
          stateRef.current = initial;
          setState(initial);
          setReady(true);
        }
      })
      .catch((err: unknown) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to open local storage.');
      });
    return () => {
      mounted = false;
      if (toastTimeout.current) clearTimeout(toastTimeout.current);
    };
  }, []);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') setToday(dayKey());
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 100);
    const timeout = setTimeout(
      () => setToday(dayKey()),
      Math.max(100, midnight.getTime() - Date.now()),
    );
    return () => clearTimeout(timeout);
  }, [today]);
  const update = useCallback((fn: Mutation) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    setState(next);
    setSaving(true);
    // Serialize writes so quick interactions cannot let an older snapshot win.
    pending.current = pending.current
      .catch(() => {})
      .then(() => repository.save(next))
      .then(() => {
        if (stateRef.current === next) {
          setSaving(false);
          setError(null);
        }
      })
      .catch(() => {
        setSaving(false);
        setError(
          'Changes could not be saved. Keep this tab open and export a backup from Settings.',
        );
      });
  }, []);
  const addEntry = useCallback(
    (entry: Omit<Entry, 'id'>) => {
      update((s) => ({ ...s, entries: [{ ...entry, id: uid() }, ...s.entries] }));
      notify('Added to your timeline');
    },
    [update, notify],
  );
  const toggleHabit = useCallback(
    (id: string, date = dayKey()) => update((s) => toggleHabitState(s, id, date)),
    [update],
  );
  const startTimer = useCallback(
    (title: string, space: Space, targetMinutes = 25) => {
      if (stateRef.current.timer) {
        notify('Finish your current timer before starting another.');
        return;
      }
      update((s) => startTimerState(s, title, space, targetMinutes));
      notify('Your time starts now. You’ve got this.');
    },
    [notify, update],
  );
  const pauseTimer = useCallback(() => update((s) => pauseTimerState(s)), [update]);
  const finishTimer = useCallback(() => {
    update((s) => finishTimerState(s));
    notify('Session saved to your timeline');
  }, [update, notify]);
  const value = {
    state,
    today,
    ready,
    error,
    saving,
    update,
    addEntry,
    toggleHabit,
    startTimer,
    pauseTimer,
    finishTimer,
    toast,
    notify,
  };
  return (
    <RawLifeContext.Provider value={value}>
      <LifeContext.Provider value={value}>{children}</LifeContext.Provider>
    </RawLifeContext.Provider>
  );
}
export function useRawLife() {
  const context = useContext(RawLifeContext);
  if (!context) throw new Error('useRawLife must be used inside LifeProvider');
  return context;
}
export function LifeDataScope({
  state,
  children,
}: {
  state: LifeState;
  children: React.ReactNode;
}) {
  const context = useRawLife();
  return <LifeContext.Provider value={{ ...context, state }}>{children}</LifeContext.Provider>;
}

export function useLife() {
  const context = useContext(LifeContext);
  if (!context) throw new Error('useLife must be used inside LifeProvider');
  return context;
}
// A stable, second-resolution snapshot of the external wall clock. Read the
// current time immediately when subscribing; idle gym screens need no timer.
const clockSnapshot = () => Math.floor(Date.now() / 1000) * 1000;
const serverClockSnapshot = () => 0;
const idleClock = () => () => {};
const subscribeClock = (listener: () => void) => {
  const interval = setInterval(listener, 1000);
  return () => clearInterval(interval);
};
export function useNow(enabled = true) {
  return useSyncExternalStore(
    enabled ? subscribeClock : idleClock,
    clockSnapshot,
    serverClockSnapshot,
  );
}
