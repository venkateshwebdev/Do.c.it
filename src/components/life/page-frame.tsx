import React from 'react';
import { Platform } from 'react-native';
import { AppShell } from './shell';
// Native screens own their shell inside the navigator; web has one root shell.
export function screen(Component: React.ComponentType) {
  return function Screen() {
    return Platform.OS === 'web' ? (
      <Component />
    ) : (
      <AppShell detail>
        <Component />
      </AppShell>
    );
  };
}
