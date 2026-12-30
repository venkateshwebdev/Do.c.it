import Recap from '@/features/recap';
import Reminders from '@/features/notifications';
import Widgets from '@/features/widgets';
import React from 'react';
import { Platform } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';
import { useLife } from '@/data/store';
import { describePin, visibleTabs } from '@/data/navigation';
import { AppShell } from './shell';
import Dashboard from '@/features/dashboard';
import Activities from '@/features/activities';
import Timeline from '@/features/timeline';
import Habits from '@/features/habits';
import Goals from '@/features/goals';
import Calendar from '@/features/calendar';
import DaysLeft from '@/features/days-left';
import Insights from '@/features/insights';
import Fitness from '@/features/fitness';
import Money from '@/features/money';
import Focus from '@/features/focus';
import Journal from '@/features/journal';
import Gaming from '@/features/gaming';
import Trackers, { TrackerDetail } from '@/features/trackers';
import Assistant from '@/features/assistant';
import Settings from '@/features/settings';
import More from '@/features/more';
import Guilt from '@/features/guilt';
const screens: Record<string, React.ComponentType> = {
  recap: Recap,
  notifications: Reminders,
  widgets: Widgets,
  overview: Dashboard,
  guilt: Guilt,
  activities: Activities,
  timeline: Timeline,
  habits: Habits,
  goals: Goals,
  calendar: Calendar,
  'days-left': DaysLeft,
  insights: Insights,
  fitness: Fitness,
  money: Money,
  focus: Focus,
  journal: Journal,
  gaming: Gaming,
  trackers: Trackers,
  assistant: Assistant,
  settings: Settings,
};
export function TabFrame({ children, path }: { children: React.ReactNode; path: string }) {
  if (Platform.OS === 'web') return <>{children}</>;
  return (
    <SafeAreaView edges={{ bottom: true }} style={{ flex: 1 }}>
      <AppShell routeOverride={path}>{children}</AppShell>
    </SafeAreaView>
  );
}
export function MoreTab() {
  return (
    <TabFrame path="/more">
      <More />
    </TabFrame>
  );
}
export function PinnedTab({ slot }: { slot: number }) {
  const { state } = useLife();
  const pin = visibleTabs(state.navigation.tabs, state.trackers)[slot];
  const option = pin && describePin(pin, state.trackers);
  if (!option) return null;
  const Component = screens[option.target];
  return (
    <TabFrame key={option.target} path={option.path}>
      {Component ? (
        <Component />
      ) : (
        <TrackerDetail trackerId={option.target.slice('tracker:'.length)} />
      )}
    </TabFrame>
  );
}
