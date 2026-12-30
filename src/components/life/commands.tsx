import { usePrivacy } from './privacy';
import { entrySections } from '@/data/privacy';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { router, type Href } from 'expo-router';
import { useLife } from '@/data/store';
import type { Command } from '@/data/commands';
import { nativePath } from '@/data/navigation';
import type { EntryKind } from '@/data/types';
import { uid } from '@/lib/format';
import { QuickLog } from './quick-log';

const CommandContext = createContext({
  openSearch: () => {},
  openLog: (_kind?: EntryKind) => {},
  executeCommand: (_command: Command) => {},
});
export const useCommands = () => useContext(CommandContext);
export const useQuickLog = () => useCommands().openLog;

// Register the app-wide shortcut once, above preloaded native screens.
export function CommandProvider({ children }: { children: React.ReactNode }) {
  const { state, ready } = useLife();
  const { authorize } = usePrivacy();
  const [log, setLog] = useState<EntryKind | null>(null);
  const [logKey, setLogKey] = useState('');
  const openSearch = useCallback(() => {
    if (Platform.OS === 'web') {
      window.dispatchEvent(new Event('docit:command-selected'));
    }
    router.navigate('/search');
    if (Platform.OS === 'web') window.dispatchEvent(new Event('docit:search-focus'));
  }, []);
  const openLog = useCallback(
    (kind: EntryKind = 'activity') => {
      void authorize(entrySections({ kind, space: 'personal' })).then((allowed) => {
        if (allowed) {
          setLogKey(uid());
          setLog(kind);
        }
      });
    },
    [authorize],
  );
  const executeCommand = useCallback(
    (command: Command) => {
      Keyboard.dismiss();
      const destination = command.destination;
      if ('log' in destination) return openLog(destination.log);
      let path = destination.path;
      if (destination.command) {
        const params = new URLSearchParams({ command: destination.command, request: uid() });
        if (destination.item) params.set('item', destination.item);
        path += `${path.includes('?') ? '&' : '?'}${params}`;
      }
      router.navigate((Platform.OS === 'web' ? path : nativePath(state, path)) as Href);
    },
    [openLog, state],
  );
  const context = useMemo(
    () => ({ openSearch, openLog, executeCommand }),
    [openSearch, openLog, executeCommand],
  );
  useEffect(() => {
    if (Platform.OS !== 'web' || !ready) return;
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !event.repeat) {
        event.preventDefault();
        event.stopPropagation();
        openSearch();
      }
    };
    window.addEventListener('keydown', shortcut, true);
    return () => window.removeEventListener('keydown', shortcut, true);
  }, [ready, openSearch]);
  return (
    <CommandContext.Provider value={context}>
      {children}
      <QuickLog
        key={logKey}
        visible={log !== null}
        initialKind={log || 'activity'}
        onClose={() => setLog(null)}
      />
    </CommandContext.Provider>
  );
}
