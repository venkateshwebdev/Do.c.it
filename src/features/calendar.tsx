import { CalendarDayButton, DayChecklist, DayDot, DotLegend } from '@/components/life/dot-calendar';
import { RADIUS } from '@/components/life/radius';
import { useRouteCommand } from '@/components/life/route-command';
import { SectionTabs } from '@/components/life/section-tabs';
import { Button, Card, IconButton, PageTitle, T, useTheme } from '@/components/life/ui';
import { calendarDate, dayProgress, dotStreak, monthDays } from '@/data/calendar';
import { useLife } from '@/data/store';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

export default function Calendar() {
  const { C, S } = useTheme();
  const { state, today } = useLife();
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState(params.view === 'year' ? 'Year' : 'Month');
  const [cursor, setCursor] = useState(() => calendarDate(today));
  const [selected, setSelected] = useState<string | null>(null);
  const year = cursor.getFullYear(),
    month = cursor.getMonth();
  const yearDates = Array.from({ length: 12 }, (_, m) =>
    monthDays(year, m).filter((d): d is string => !!d),
  ).flat();
  const complete = yearDates.filter(
    (date) => dayProgress(state, date, today).status === 'complete',
  ).length;
  const streak = dotStreak(state, today);
  const move = (delta: number) => {
    const next =
      view === 'Year' ? new Date(year + delta, month, 1, 12) : new Date(year, month + delta, 1, 12);
    if (next.getFullYear() >= 1900 && next.getFullYear() <= 9999) setCursor(next);
  };
  const jumpToday = () => {
    setCursor(calendarDate(today));
    setView('Month');
    setSelected(today);
  };
  useRouteCommand({ today: jumpToday });
  return (
    <View style={S.stack}>
      <PageTitle title="Dot calendar" subtitle="Finish your day. Fill your dot." />
      {/* <SectionRecapLink section="calendar" label="Make a Calendar card" /> */}
      <View style={S.between}>
        <SectionTabs options={['Month', 'Year']} value={view} onChange={setView} />
        <Button small variant="ghost" onPress={jumpToday}>
          Today
        </Button>
      </View>
      <Card style={{ gap: 18 }}>
        <View style={S.between}>
          <IconButton
            name="chevron-left"
            label={`Previous ${view.toLowerCase()}`}
            onPress={() => move(-1)}
          />
          <T size={20} weight="700">
            {view === 'Year'
              ? year
              : cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </T>
          <IconButton
            name="chevron-right"
            label={`Next ${view.toLowerCase()}`}
            onPress={() => move(1)}
          />
        </View>
        {view === 'Month' ? (
          <View>
            <View style={{ flexDirection: 'row' }}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, i) => (
                <View
                  key={i}
                  style={{ width: `${100 / 7}%`, alignItems: 'center', paddingBottom: 8 }}
                >
                  <T size={11} color={C.muted}>
                    {label}
                  </T>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {monthDays(year, month).map((date, i) =>
                date ? (
                  <CalendarDayButton key={date} date={date} onPress={() => setSelected(date)} />
                ) : (
                  <View key={`blank-${i}`} style={{ width: `${100 / 7}%` }} />
                ),
              )}
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {Array.from({ length: 12 }, (_, m) => {
              const days = monthDays(year, m);
              const name = new Date(year, m, 1, 12).toLocaleDateString('en-US', { month: 'long' });
              const count = days.filter(
                (d) => d && dayProgress(state, d, today).status === 'complete',
              ).length;
              return (
                <Pressable
                  key={m}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${name} ${year}, ${count} completed days`}
                  onPress={() => {
                    setCursor(new Date(year, m, 1, 12));
                    setView('Month');
                  }}
                  style={({ pressed }) => ({
                    flexGrow: 1,
                    flexBasis: '45%',
                    minWidth: 100,
                    padding: 10,
                    borderRadius: RADIUS.control,
                    backgroundColor: pressed ? C.redSoft : C.bg,
                    gap: 8,
                  })}
                >
                  <View style={S.between}>
                    <T size={11} weight="600">
                      {name}
                    </T>
                    {count > 0 && (
                      <T size={10} color={C.red}>
                        {count}
                      </T>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {days.map((date, i) => {
                      const progress = date ? dayProgress(state, date, today) : null;
                      return (
                        <View
                          key={date || `empty-${i}`}
                          style={{
                            width: `${100 / 7}%`,
                            height: 16,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {progress && (
                            <DayDot
                              status={progress.status}
                              done={progress.done}
                              total={progress.total}
                              size={8}
                            />
                          )}
                        </View>
                      );
                    })}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
        <DotLegend />
        <T size={11} color={C.muted}>
          {view === 'Year'
            ? 'Tap a month to open its days.'
            : 'Tap a dot to plan, check off, or review that day.'}{' '}
          Empty days never count as complete.
        </T>
      </Card>
      <View style={[S.row, { gap: 12 }]}>
        <Card style={{ flex: 1, gap: 6 }}>
          <T size={25} weight="700" color={C.red}>
            {complete}
          </T>
          <T size={12} color={C.muted}>
            complete days in {year}
          </T>
        </Card>
        <Card style={{ flex: 1, gap: 6 }}>
          <T size={25} weight="700">
            {streak}
          </T>
          <T size={12} color={C.muted}>
            day current streak
          </T>
        </Card>
      </View>
      {selected && (
        <DayChecklist key={selected} date={selected} onClose={() => setSelected(null)} />
      )}
    </View>
  );
}
