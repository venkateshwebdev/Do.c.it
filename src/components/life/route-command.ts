import { useCallback, useRef } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';

// Consume an intent only on the focused screen. Native tabs keep other screens
// mounted, and the same command must be usable again after its form is closed.
export function useRouteCommand(handlers: Record<string, (item?: string) => void>) {
  const { command, request, item } = useLocalSearchParams<{
    command?: string;
    request?: string;
    item?: string;
  }>();
  const handled = useRef('');
  useFocusEffect(
    useCallback(() => {
      if (!command || !handlers[command]) return;
      const key = `${command}:${request || ''}:${item || ''}`;
      if (handled.current === key) return;
      handled.current = key;
      router.setParams({ command: undefined, request: undefined, item: undefined });
      handlers[command](item);
    }, [command, request, item, handlers]),
  );
}
