import { closePrivateOverlays } from '@/services/privacy-events';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { LifeDataScope, useRawLife } from '@/data/store';
import { privateState, routeLocks } from '@/data/privacy';
import {
  authenticate,
  biometricAvailability,
  readLocks,
  shieldAppSwitcher,
  writeLocks,
} from '@/services/biometrics';
import { Button, Card, T, useTheme } from './ui';
import { Icon } from './icon';

type Privacy = {
  locks: string[];
  hidden: string[];
  busy: boolean;
  error: string;
  authorize: (targets: readonly string[], reason?: string) => Promise<boolean>;
  toggle: (target: string) => Promise<void>;
  lockNow: () => void;
};
const Context = createContext<Privacy | null>(null);
export function usePrivacy() {
  const value = useContext(Context);
  if (!value) throw new Error('PrivacyProvider missing');
  return value;
}
export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const { state } = useRawLife();
  const { C } = useTheme();
  const [locks, setLocks] = useState<string[]>([]);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const generation = useRef(0);
  const [inactive, setInactive] = useState(AppState.currentState !== 'active');
  const load = useCallback(
    () =>
      readLocks()
        .then((saved) => {
          setError('');
          setLocks(saved);
          setReady(true);
        })
        .catch((e: unknown) => {
          setError(e instanceof Error ? e.message : 'Unable to load privacy settings.');
        }),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const lockNow = useCallback(() => {
    generation.current++;
    closePrivateOverlays();
    setUnlocked([]);
  }, []);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (status) => {
      setInactive(status !== 'active');
      // System biometric prompts can make iOS inactive. Only a real background
      // transition invalidates the in-flight authorization.
      if (status === 'background') lockNow();
    });
    return () => listener.remove();
  }, [lockNow]);
  useEffect(() => {
    if (ready) void shieldAppSwitcher(locks.length > 0).catch(() => {});
  }, [ready, locks.length]);
  const authorize = useCallback(
    async (targets: readonly string[], reason = 'Unlock your private section') => {
      const needed = targets.filter(
        (target) => locks.includes(target) && !unlocked.includes(target),
      );
      if (!needed.length) return true;
      if (inFlight.current) return false;
      inFlight.current = true;
      setBusy(true);
      setError('');
      const version = generation.current;
      try {
        await authenticate(reason);
        if (version !== generation.current) return false;
        setUnlocked((values) => [...new Set([...values, ...needed])]);
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unlock failed.');
        return false;
      } finally {
        inFlight.current = false;
        setBusy(false);
      }
    },
    [locks, unlocked],
  );
  const toggle = useCallback(
    async (target: string) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setBusy(true);
      setError('');
      const version = generation.current;
      try {
        if (!locks.includes(target)) {
          const status = await biometricAvailability();
          if (!status.available) throw new Error(status.label);
        }
        await authenticate(locks.includes(target) ? 'Remove section lock' : 'Enable section lock');
        if (version !== generation.current) return;
        const next = locks.includes(target)
          ? locks.filter((key) => key !== target)
          : [...locks, target];
        await writeLocks(next);
        setLocks(next);
        if (version === generation.current)
          setUnlocked((values) => [...new Set([...values, target])]);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not update this lock.');
      } finally {
        inFlight.current = false;
        setBusy(false);
      }
    },
    [locks],
  );
  const hidden = useMemo(() => locks.filter((key) => !unlocked.includes(key)), [locks, unlocked]);
  const visible = useMemo(() => privateState(state, hidden), [state, hidden]);
  if (!ready)
    return (
      <View
        style={{ flex: 1, padding: 24, gap: 16, justifyContent: 'center', backgroundColor: C.bg }}
      >
        {error ? (
          <>
            <T>{error}</T>
            <Button onPress={() => void load()}>Retry privacy settings</Button>
          </>
        ) : (
          <ActivityIndicator color={C.red} />
        )}
      </View>
    );
  return (
    <Context.Provider value={{ locks, hidden, busy, error, authorize, toggle, lockNow }}>
      <LifeDataScope state={visible}>{children}</LifeDataScope>
      {inactive && locks.length > 0 && (
        <View
          pointerEvents="auto"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: C.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="lock" color={C.red} size={36} />
        </View>
      )}
    </Context.Provider>
  );
}
export function SectionGate({
  path,
  targets,
  children,
}: {
  path?: string;
  targets?: string[];
  children: React.ReactNode;
}) {
  const { locks, hidden, busy, error, authorize } = usePrivacy();
  const required = targets || routeLocks(path || '', locks);
  if (!required.some((key) => hidden.includes(key))) return <>{children}</>;
  return (
    <Card style={{ gap: 18, marginVertical: 24, alignItems: 'center' }}>
      <Icon name="lock" size={32} />
      <T size={22} weight="700">
        Private section
      </T>
      <T size={13} style={{ textAlign: 'center' }}>
        Unlock with Face ID, fingerprint, or your device passcode.
      </T>
      <Button icon="lock" disabled={busy} onPress={() => void authorize(required)}>
        {busy ? 'Verifying…' : 'Unlock'}
      </Button>
      {!!error && <T size={12}>{error}</T>}
    </Card>
  );
}
