import React from 'react';
import { View } from 'react-native';
import { useLife, useNow } from '@/data/store';
import { planReminders } from '@/data/reminders';
import { calendarDate } from '@/data/calendar';
import { useDeviceServices } from '@/components/life/device-services';
import { Button, Card, Empty, PageTitle, T, useTheme } from '@/components/life/ui';
import { useGo } from '@/components/life/shell';
export default function Reminders() {
  const { state } = useLife();
  const { preferences, granted, rest } = useDeviceServices();
  const { C, S } = useTheme();
  const go = useGo();
  const now = useNow();
  // Keep approaching deadlines visible after their notification has fired.
  const plan = planReminders(state, { ...preferences, notifications: true }, now, rest, true);
  return (
    <View style={S.stack}>
      <PageTitle title="Reminders" subtitle="A little nudge, when it matters." />
      <Card style={{ gap: 10 }}>
        <T weight="600">
          {preferences.notifications && granted
            ? 'Local reminders are on'
            : 'Your upcoming reminders'}
        </T>
        <T size={13} color={C.muted}>
          Deadlines are grouped into one quiet reminder at 6 pm. Focus and rest alerts follow the
          timers you start. Reminders are planned up to 30 days ahead and refreshed when you use the
          app.
        </T>
        <Button variant="ghost" icon="sliders" onPress={() => go('/settings')}>
          Reminder settings
        </Button>
      </Card>
      {plan.length ? (
        plan.map((item) => (
          <Card key={item.id} style={{ gap: 10 }}>
            <T size={11} color={C.red} weight="600">
              {item.dueDay
                ? `Due ${calendarDate(item.dueDay).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}`
                : new Date(item.at).toLocaleString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
            </T>
            <T size={18} weight="600">
              {item.kind === 'deadline'
                ? 'Coming up soon'
                : item.kind === 'rest'
                  ? 'Next set'
                  : 'Session complete'}
            </T>
            {item.items.map((title, index) => (
              <T key={`${title}-${index}`} size={13} color={C.muted}>
                {title}
              </T>
            ))}
            <View style={S.wrap}>
              <Button
                variant="ghost"
                onPress={() => go(item.kind === 'deadline' ? '/goals' : item.path)}
              >
                Open {item.kind === 'deadline' ? 'goals' : 'session'}
              </Button>
              {item.kind === 'deadline' && (
                <Button variant="ghost" onPress={() => go('/days-left')}>
                  Open milestones
                </Button>
              )}
            </View>
          </Card>
        ))
      ) : (
        <Card>
          <Empty
            icon="bell"
            title="Nothing needs a nudge."
            description="Upcoming goals, milestones, and your active timers will appear here. No reminders for the sake of reminders."
          />
        </Card>
      )}
    </View>
  );
}
