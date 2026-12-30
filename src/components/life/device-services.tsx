import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { router, type Href } from 'expo-router';
import { useRawLife } from '@/data/store';
import { storage } from '@/data/storage';
import {
  defaultDevicePreferences,
  parseDevicePreferences,
  planReminders,
  type DevicePreferences,
  type RestReminder,
} from '@/data/reminders';
import { privateState } from '@/data/privacy';
import { nativePath } from '@/data/navigation';
import { usePrivacy } from './privacy';
import {
  listenNotifications,
  notificationPermission,
  reconcileNotifications,
  requestNotifications,
} from '@/services/notifications';
import { syncWidgets } from '@/services/widgets';

const KEY = 'docit.device-preferences.v1';
type Device = {
  preferences: DevicePreferences;
  ready: boolean;
  error: string;
  granted: boolean;
  busy: boolean;
  rest: RestReminder;
  setRest: (rest: RestReminder) => void;
  change: (patch: Partial<DevicePreferences>) => Promise<void>;
  enableNotifications: () => Promise<void>;
};
const Context = createContext<Device | null>(null);
export function useDeviceServices() {
  const value = useContext(Context);
  if (!value) throw new Error('DeviceServicesProvider missing');
  return value;
}
export function DeviceServicesProvider({ children }: { children: React.ReactNode }) {
  const { state, ready: dataReady, today } = useRawLife();
  const { locks } = usePrivacy();
  const [preferences, setPreferences] = useState(defaultDevicePreferences);
  const [ready, setReady] = useState(false);
  const [granted, setGranted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [rest, setRest] = useState<RestReminder>(null);
  const [refresh, setRefresh] = useState(0);
  const preferencesRef = useRef(preferences);
  const queue = useRef(Promise.resolve());
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    void storage
      .get(KEY)
      .then((raw) => {
        const next = parseDevicePreferences(raw);
        preferencesRef.current = next;
        setPreferences(next);
        setReady(true);
      })
      .catch(() => {
        setError('Device preferences could not be loaded. Reopen the app to retry.');
      });
  }, []);
  useEffect(() => {
    const check = () => {
      void notificationPermission()
        .then(setGranted)
        .catch(() => setGranted(false));
      setRefresh((v) => v + 1);
    };
    check();
    const listener = AppState.addEventListener('change', (status) => {
      if (status === 'active') check();
    });
    return () => listener.remove();
  }, []);
  const change = useCallback(
    async (patch: Partial<DevicePreferences>) => {
      if (!ready) return;
      const next = { ...preferencesRef.current, ...patch };
      preferencesRef.current = next;
      setPreferences(next);
      setError('');
      writes.current = writes.current
        .catch(() => {})
        .then(() => storage.set(KEY, JSON.stringify(next)));
      try {
        await writes.current;
      } catch {
        setError('Preferences could not be saved. Keep the app open and try again.');
      }
    },
    [ready],
  );
  const enableNotifications = useCallback(async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError('');
    try {
      const allowed = await requestNotifications();
      setGranted(allowed);
      if (allowed) await change({ notifications: true });
      else
        setError(
          Platform.OS === 'web'
            ? 'Scheduled reminders are available in the iOS and Android app. Upcoming items are still shown here.'
            : 'Notifications are disabled. You can allow them in your device settings.',
        );
    } catch {
      setError('Could not enable notifications on this device.');
    } finally {
      setBusy(false);
    }
  }, [busy, ready, change]);
  useEffect(() => {
    if (!ready || !dataReady) return;
    const next = planReminders(state, preferences, Date.now(), rest);
    queue.current = queue.current
      .catch(() => {})
      .then(() => reconcileNotifications(next))
      .catch(() => {
        setError(
          'Some reminders could not be scheduled. Check notification access in device settings.',
        );
      });
  }, [state, preferences, rest, today, refresh, ready, dataReady, granted]);
  useEffect(() => {
    if (!ready || !dataReady) return;
    return listenNotifications((path) =>
      router.navigate((Platform.OS === 'web' ? path : nativePath(state, path)) as Href),
    );
  }, [ready, dataReady, state]);
  useEffect(() => {
    if (!ready || !dataReady) return;
    // Widgets always exclude configured private sections, even during an unlock.
    void syncWidgets(privateState(state, locks), preferences.widgets, locks).catch(() =>
      setError('Widgets could not refresh. Reopen the app to retry.'),
    );
  }, [ready, dataReady, state, preferences.widgets, locks, today, refresh]);
  return (
    <Context.Provider
      value={{
        preferences,
        ready,
        error,
        granted,
        busy,
        rest,
        setRest,
        change,
        enableNotifications,
      }}
    >
      {children}
    </Context.Provider>
  );
}
