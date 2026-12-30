import { SectionGate } from './privacy';
import { nativePath, tabBarItems, tabOptions } from '@/data/navigation';
import { useLife, useNow } from '@/data/store';
import { clockTime, timerSeconds } from '@/lib/format';
import { router, usePathname, type Href } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from './brand';
import { useCommands } from './commands';
import { CountdownSection, useCountdowns } from './countdowns';
import { Icon, ICON_METRICS } from './icon';
import { CompactPageHeadingContext, type PageHeading } from './page-heading';
import { RADIUS } from './radius';
import { IconButton, T, useTheme } from './ui';
export { useQuickLog } from './commands';
export function useGo() {
  const { state } = useLife();
  return (path: string) =>
    router.navigate((Platform.OS === 'web' ? path : nativePath(state, path)) as Href);
}
function TimerPill() {
  const { C, S } = useTheme();
  const go = useGo();
  const { state, pauseTimer, finishTimer } = useLife();
  const now = useNow();
  if (!state.timer) return null;
  return (
    <View
      style={[
        S.row,
        {
          gap: 8,
          paddingHorizontal: 16,
          paddingVertical: 8,
          backgroundColor: C.surface,
          borderTopWidth: 1,
          borderColor: C.line,
        },
      ]}
    >
      <Pressable
        style={{ flex: 1 }}
        onPress={() => go('/focus')}
        accessibilityRole="button"
        accessibilityLabel="Open active timer"
      >
        <T size={13} weight="600" lines={1}>
          {state.timer.title}
        </T>
        <T size={12} color={C.red}>
          {clockTime(timerSeconds(state.timer, now))}
          {state.timer.paused ? ' · Paused' : ''}
        </T>
      </Pressable>
      <IconButton
        name={state.timer.paused ? 'play' : 'pause'}
        label={state.timer.paused ? 'Resume timer' : 'Pause timer'}
        onPress={pauseTimer}
        color={C.red}
      />
      <IconButton name="stop" label="Finish session" onPress={finishTimer} />
    </View>
  );
}
export function AppShell({
  children,
  routeOverride,
  detail = false,
}: {
  children: React.ReactNode;
  routeOverride?: string;
  detail?: boolean;
}) {
  const { C, S } = useTheme();
  const { state, ready, error, toast } = useLife();
  const go = useGo();
  const pathname = usePathname();
  const path = routeOverride || pathname;
  const sectionPath = path === '/overview' ? '/' : path;
  const sectionTarget = tabOptions(state.trackers).find(
    (section) => section.path === sectionPath,
  )?.target;
  const fallbackHeading =
    tabOptions(state.trackers).find((section) => section.path === sectionPath)?.label ||
    (sectionPath === '/search'
      ? 'Search'
      : sectionPath === '/customize-tabs'
        ? 'Your tabs'
        : sectionPath === '/more'
          ? 'More'
          : 'Tracker');
  const [pageHeading, setPageHeading] = useState<(PageHeading & { path: string }) | null>(null);
  const registerHeading = useCallback(
    (heading: PageHeading | null) => setPageHeading(heading ? { ...heading, path } : null),
    [path],
  );
  const currentHeading = pageHeading?.path === path ? pageHeading : null;
  const heading = currentHeading?.title || fallbackHeading;
  const subtitle =
    sectionPath === '/'
      ? new Date().toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })
      : currentHeading?.subtitle;
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 1100;
  const insets = useSafeAreaInsets();
  const { openLog, openSearch } = useCommands();
  const openCountdowns = useCountdowns();
  const nav = tabBarItems(state.navigation.tabs, state.trackers);
  const navigate = go;
  if (!ready)
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          backgroundColor: C.bg,
        }}
      >
        {error ? <T>{error}</T> : <ActivityIndicator color={C.red} />}
      </View>
    );
  return (
    <>
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.bg }}>
        {desktop && (
          <View
            style={{
              width: 208,
              padding: 20,
              paddingTop: 32,
              backgroundColor: C.surface,
              borderRightWidth: 1,
              borderColor: C.line,
              gap: 10,
            }}
          >
            <View style={{ marginBottom: 24 }}>
              <Brand desktop />
            </View>
            {nav.map((n) => (
              <Pressable
                key={n.target}
                onPress={() => (n.target === 'log' ? openLog() : navigate(n.path))}
                accessibilityRole="button"
                style={[
                  S.row,
                  {
                    gap: 12,
                    padding: 14,
                    borderRadius: RADIUS.control,
                    backgroundColor: path === n.path ? C.redSoft : 'transparent',
                  },
                ]}
              >
                <Icon name={n.icon} color={path === n.path ? C.red : C.muted} />
                <T size={14} weight="600" color={path === n.path ? C.red : C.ink}>
                  {n.label}
                </T>
              </Pressable>
            ))}
            <View style={{ flex: 1 }} />
            <Pressable
              style={[S.row, { gap: 12, padding: 14 }]}
              onPress={() => navigate('/settings')}
              accessibilityRole="button"
            >
              <Icon name="settings" color={C.muted} />
              <T>Settings</T>
            </Pressable>
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <View
            style={[
              S.between,
              {
                paddingTop: desktop ? 8 : insets.top + 4,
                paddingHorizontal: desktop ? 32 : 16,
                paddingBottom: 4,
                backgroundColor: C.bg,
              },
            ]}
          >
            <View style={[S.row, { flex: 1, minWidth: 0, gap: 4, paddingRight: 8 }]}>
              {((detail && Platform.OS !== 'web') || sectionPath === '/search') && (
                <IconButton
                  name="chevron-left"
                  label="Go back"
                  onPress={() => (router.canGoBack() ? router.back() : go('/more'))}
                  style={{ marginLeft: -8 }}
                />
              )}
              {!desktop && (
                <View
                  accessibilityRole="header"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 44,
                    justifyContent: 'center',
                    paddingLeft: 4,
                  }}
                >
                  <T
                    size={22}
                    weight="700"
                    lines={sectionPath === '/guilt' ? 2 : 1}
                    style={{ letterSpacing: -0.6 }}
                  >
                    {heading}
                  </T>
                  {!!subtitle && (
                    <T size={11} color={C.muted} lines={sectionPath === '/' ? 1 : 2}>
                      {subtitle}
                    </T>
                  )}
                </View>
              )}
            </View>
            <View style={[S.row, { gap: 4, flexShrink: 0 }]}>
              {currentHeading?.action && (
                <IconButton
                  name={currentHeading?.action?.icon || 'plus'}
                  label={currentHeading?.action?.label || 'Quick log'}
                  onPress={currentHeading?.action?.onPress || (() => openLog())}
                  color={C.red}
                  style={{ backgroundColor: C.redSoft, borderRadius: RADIUS.control }}
                />
              )}
              {(desktop || sectionPath === '/') && (
                <IconButton
                  name="bell"
                  label="Upcoming reminders"
                  onPress={() => go('/notifications')}
                />
              )}
              <IconButton name="search" label="Search" onPress={openSearch} />
              {(sectionTarget || currentHeading?.secondaryAction) && (
                <IconButton
                  name="sliders"
                  label="Page controls"
                  onPress={() =>
                    openCountdowns({
                      kind: 'manage',
                      target: sectionTarget,
                      title: heading,
                      action: currentHeading?.secondaryAction,
                    })
                  }
                />
              )}
            </View>
          </View>
          {!!error && (
            <View style={{ padding: 12, backgroundColor: C.redSoft }}>
              <T color={C.red} size={12}>
                {error}
              </T>
            </View>
          )}
          <CompactPageHeadingContext.Provider
            value={{ compact: !desktop, register: registerHeading }}
          >
            {sectionPath === '/search' ? (
              <View
                style={{
                  flex: 1,
                  minHeight: 0,
                  paddingHorizontal: desktop ? 32 : 20,
                  paddingTop: 6,
                  paddingBottom: 16 + (detail && Platform.OS !== 'web' ? insets.bottom : 0),
                  maxWidth: 1200,
                  width: '100%',
                  alignSelf: 'center',
                }}
              >
                <SectionGate path={sectionPath}>{children}</SectionGate>
              </View>
            ) : (
              <ScrollView
                key={path}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  padding: desktop ? 32 : 20,
                  paddingTop: 6,
                  paddingBottom: 28 + (detail && Platform.OS !== 'web' ? insets.bottom : 0),
                  maxWidth: 1200,
                  width: '100%',
                  alignSelf: 'center',
                }}
              >
                <SectionGate path={sectionPath}>
                  {sectionTarget && <CountdownSection target={sectionTarget} position="top" />}
                  {children}
                  {sectionTarget && <CountdownSection target={sectionTarget} position="bottom" />}
                </SectionGate>
              </ScrollView>
            )}
          </CompactPageHeadingContext.Provider>
          {!!state.timer && <TimerPill />}
          {!desktop && Platform.OS === 'web' && (
            <View
              style={{
                flexDirection: 'row',
                paddingTop: 8,
                paddingBottom: Math.max(insets.bottom, 10),
                backgroundColor: C.surface,
                borderTopWidth: 1,
                borderColor: C.line,
              }}
            >
              {nav.map((n) => (
                <Pressable
                  key={n.target}
                  onPress={() => (n.target === 'log' ? openLog() : navigate(n.path))}
                  accessibilityRole={n.target === 'log' ? 'button' : 'tab'}
                  accessibilityState={{ selected: path === n.path }}
                  accessibilityLabel={n.label}
                  style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 4, paddingVertical: 4 }}
                >
                  <View
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 5,
                      borderRadius: 16,
                      backgroundColor: path === n.path ? C.redSoft : 'transparent',
                    }}
                  >
                    <Icon
                      name={n.icon}
                      color={path === n.path ? C.red : C.muted}
                      size={ICON_METRICS.tabSize}
                    />
                  </View>
                  <T size={10} color={path === n.path ? C.red : C.muted} weight="600" lines={1}>
                    {n.label}
                  </T>
                </Pressable>
              ))}
            </View>
          )}
        </View>
        {!!toast && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: Platform.OS === 'web' && !desktop ? 94 : 24,
              left: desktop ? 230 : 20,
              right: 20,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                backgroundColor: C.ink,
                paddingVertical: 12,
                paddingHorizontal: 18,
                borderRadius: RADIUS.control,
              }}
            >
              <T size={13} color={C.bg}>
                {toast}
              </T>
            </View>
          </View>
        )}
      </View>
    </>
  );
}
