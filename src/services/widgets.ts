import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import type { LifeState } from '@/data/types';
import { widgetCards } from '@/data/widgets';
import { offsetDay } from '@/data/calendar';
import { dayKey } from '@/lib/format';
export function widgetsAvailable() {
  return Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
}
export async function syncWidgets(state: LifeState, enabled: boolean, locks: readonly string[]) {
  if (!widgetsAvailable()) return;
  const { TodayWidget, FocusWidget, MilestoneWidget } = await import('@/widgets/cards');
  const today = dayKey();
  const cards = widgetCards(state, enabled, locks, today);
  const widgets = [TodayWidget, FocusWidget, MilestoneWidget];
  widgets.forEach((widget, index) => {
    if (Platform.OS === 'ios') {
      const tomorrow = offsetDay(today, 1);
      // The date-bound snapshot expires at midnight even if the app stays closed.
      // No background process or invented progress is needed.
      widget.updateTimeline([
        { date: new Date(), props: cards[index] },
        {
          date: new Date(`${tomorrow}T00:00:00`),
          props: {
            ...cards[index],
            value: enabled ? 'New day.' : 'Doc.it',
            detail: enabled ? 'Open Doc.it to refresh' : 'Enable widgets in Settings',
            footer: 'Do it. Document it.',
          },
        },
      ]);
    } else widget.updateSnapshot(cards[index]);
  });
}
