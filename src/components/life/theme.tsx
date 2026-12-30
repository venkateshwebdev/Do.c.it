import { RADIUS } from './radius';
import React, { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';

export const palettes = {
  light: {
    bg: '#F6F6F7',
    surface: '#FFFFFF',
    ink: '#151518',
    muted: '#707078',
    subtle: '#898991',
    line: '#E5E5E9',
    red: '#D92D3A',
    redDark: '#BB1F2C',
    redSoft: '#FDECEE',
    black: '#19191D',
    white: '#FFFFFF',
  },
  dark: {
    bg: '#0C0C0E',
    surface: '#18181C',
    ink: '#F5F5F7',
    muted: '#A2A2AD',
    subtle: '#898994',
    line: '#2C2C33',
    red: '#FF5A65',
    redDark: '#DB3544',
    redSoft: '#321C22',
    black: '#202025',
    white: '#FFFFFF',
  },
};
function styles(C: typeof palettes.light) {
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center' },
    between: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    stack: { gap: 22 },
    card: {
      backgroundColor: C.surface,
      borderWidth: 1,
      borderColor: C.line,
      borderRadius: RADIUS.card,
      padding: 18,
      minWidth: 0,
    },
    divider: { height: 1, backgroundColor: C.line },
    flex: { flex: 1, minWidth: 0 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  });
}
const ThemeContext = createContext({ C: palettes.light, S: styles(palettes.light), isDark: false });
export const useTheme = () => useContext(ThemeContext);
const subscribeHydration = () => () => {};
const clientHydrated = () => true;
const serverHydrated = () => false;
export function AppTheme({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(subscribeHydration, clientHydrated, serverHydrated);
  const scheme = useColorScheme();
  // Match SSR for the first web render, then adopt the device theme after hydration.
  const isDark = scheme === 'dark' && (Platform.OS !== 'web' || hydrated);
  const value = useMemo(() => {
    const C = isDark ? palettes.dark : palettes.light;
    return { C, S: styles(C), isDark };
  }, [isDark]);
  useEffect(() => {
    if (Platform.OS !== 'web') void SystemUI.setBackgroundColorAsync(value.C.bg);
  }, [value.C.bg]);
  const base = isDark ? DarkTheme : DefaultTheme;
  return (
    <ThemeContext.Provider value={value}>
      <ThemeProvider
        value={{
          ...base,
          colors: {
            ...base.colors,
            primary: value.C.red,
            background: value.C.bg,
            card: value.C.surface,
            text: value.C.ink,
            border: value.C.line,
            notification: value.C.red,
          },
        }}
      >
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
}
