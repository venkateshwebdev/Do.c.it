import { usePrivacy } from '@/components/life/privacy';
import { GuiltPreview } from '@/components/life/guilt-preview';
import { RADIUS } from '@/components/life/radius';
import { DotCalendarPreview } from '@/components/life/dot-calendar';
import { View, Pressable, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import type { Entry } from '@/data/types';
import { dayKey, duration, entryIcon, money, time } from '@/lib/format';
import { Button, Card, Empty, SectionTitle, T, useTheme } from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { useGo, useQuickLog } from '@/components/life/shell';
import { useCompactPageHeading } from '@/components/life/page-heading';
export default function Dashboard() {
  const { C, S } = useTheme();
  const { state, toggleHabit } = useLife();
  const { hidden } = usePrivacy();
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 300;
  const compactHeading = useCompactPageHeading();
  const go = useGo();
  const log = useQuickLog();
  const today = state.entries
    .filter((e) => dayKey(e.at) === dayKey())
    .sort((a, b) => b.at.localeCompare(a.at));
  const habits = state.habits.slice(0, 4);
  const done = state.habits.filter((h) => h.completions.includes(dayKey())).length;
  const totalTime = today.reduce((n, e) => n + (e.duration || 0), 0);
  const spent = today.filter((e) => e.kind === 'expense').reduce((n, e) => n + (e.amount || 0), 0);
  return (
    <View style={S.stack}>
      {!compactHeading && (
        <View style={[S.between, { marginBottom: 4 }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <T size={13} color={C.muted}>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </T>
            <T size={34} weight="700" style={{ letterSpacing: -1.2 }}>
              Today
            </T>
          </View>
        </View>
      )}
      <DotCalendarPreview />
      {(!!state.entries.length || !!state.habits.length) && (
        <Card style={{ gap: 18 }}>
          <SectionTitle title="Your day so far" />
          <View style={{ flexDirection: compact ? 'column' : 'row', gap: compact ? 14 : 8 }}>
            {[
              { label: 'Tracked', value: duration(totalTime) },
              { label: 'Habits', value: `${done}/${state.habits.length}` },
              {
                label: 'Spent',
                value: hidden.includes('money') ? 'Locked' : money(spent, state.profile.currency),
              },
            ].map((item) => (
              <View
                key={item.label}
                style={{
                  flex: compact ? undefined : 1,
                  flexDirection: compact ? 'row' : 'column',
                  justifyContent: 'space-between',
                  gap: 5,
                  minWidth: 0,
                }}
              >
                <T color={C.muted} size={12}>
                  {item.label}
                </T>
                <T weight="700" size={21} lines={1}>
                  {item.value}
                </T>
              </View>
            ))}
          </View>
        </Card>
      )}
      <View style={{ flexDirection: compact ? 'column' : 'row', alignItems: 'stretch', gap: 12 }}>
        {[
          { label: 'Activity', icon: 'activity', path: '/activities' },
          { label: 'Expense', icon: 'wallet', path: '' },
          { label: 'Focus', icon: 'target', path: '/focus' },
        ].map((a) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            onPress={() => (a.path ? go(a.path) : log('expense'))}
            style={[
              S.card,
              {
                flex: compact ? undefined : 1,
                flexDirection: 'row',
                paddingVertical: 12,
                paddingHorizontal: 8,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
              },
            ]}
          >
            <Icon name={a.icon} color={C.red} size={18} />
            <T size={12} weight="600">
              {a.label}
            </T>
          </Pressable>
        ))}
      </View>
      <GuiltPreview />
      <View style={{ gap: 6, paddingTop: 4 }}>
        <SectionTitle
          title="Daily habits"
          action={
            <Button small variant="ghost" onPress={() => go('/habits')}>
              {habits.length ? 'View all' : 'Create'}
            </Button>
          }
        />
        {habits.length ? (
          habits.map((h) => {
            const checked = h.completions.includes(dayKey());
            return (
              <Pressable
                key={h.id}
                onPress={() => toggleHabit(h.id)}
                accessibilityRole="checkbox"
                accessibilityLabel={h.title}
                accessibilityState={{ checked }}
                style={[S.row, { gap: 12, paddingVertical: 12 }]}
              >
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: RADIUS.icon,
                    borderWidth: 1.5,
                    borderColor: checked ? C.red : C.line,
                    backgroundColor: checked ? C.red : C.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {checked && <Icon name="check" color={C.white} size={17} />}
                </View>
                <View style={{ flex: 1 }}>
                  <T weight="500" size={14}>
                    {h.title}
                  </T>
                  <T color={C.muted} size={12}>
                    {h.target}
                  </T>
                </View>
              </Pressable>
            );
          })
        ) : (
          <View
            style={{ backgroundColor: C.surface, padding: 16, borderRadius: RADIUS.card, gap: 5 }}
          >
            <T size={14} weight="500">
              Start with one small promise.
            </T>
            <T color={C.muted} size={12}>
              Create a habit. Show up again tomorrow.
            </T>
          </View>
        )}
      </View>
      <View style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 20 }}>
        <SectionTitle
          title="Recent moments"
          action={
            <Button small variant="ghost" onPress={() => go('/timeline')}>
              Timeline
            </Button>
          }
        />
        {today.slice(0, 4).map((entry, i, arr) => (
          <ActivityRow key={entry.id} entry={entry} last={i === arr.length - 1} />
        ))}
        {!today.length && (
          <Empty
            icon="clock"
            title="Nothing logged yet"
            description="Your day will come together here."
          />
        )}
      </View>
    </View>
  );
}
export function ActivityRow({ entry: e, last = false }: { entry: Entry; last?: boolean }) {
  const { C, S } = useTheme();
  const go = useGo();
  const { state } = useLife();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => go(`/timeline?entry=${e.id}`)}
      style={[
        S.row,
        { gap: 12, paddingVertical: 14, borderBottomWidth: last ? 0 : 1, borderColor: C.line },
      ]}
    >
      <View style={{ padding: 9, backgroundColor: C.redSoft, borderRadius: RADIUS.icon }}>
        <Icon name={entryIcon(e)} size={16} color={C.red} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T size={14} weight="500" lines={1}>
          {e.title}
        </T>
        <T size={12} color={C.muted}>
          {time(e.at)}
          {e.duration ? ` · ${duration(e.duration)}` : ''}
        </T>
      </View>
      {['expense', 'income'].includes(e.kind) && (
        <T size={13} weight="600">
          {money(e.amount || 0, state.profile.currency)}
        </T>
      )}
    </Pressable>
  );
}
