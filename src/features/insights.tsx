import { usePrivacy } from '@/components/life/privacy';
import { RADIUS } from '@/components/life/radius';
import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import { SPACES } from '@/data/catalog';
import { dayKey, duration, money, shiftedDay, sumDuration } from '@/lib/format';
import {
  Button,
  Card,
  Chip,
  Empty,
  PageTitle,
  Progress,
  SectionTitle,
  T,
  useTheme,
} from '@/components/life/ui';
import { Bars } from '@/components/life/charts';
import { Icon } from '@/components/life/icon';
import { useGo } from '@/components/life/shell';
export default function Insights() {
  const { C, S } = useTheme();
  const go = useGo();
  const { state } = useLife();
  const { hidden } = usePrivacy();
  const { width, fontScale } = useWindowDimensions();
  const compactStats = width / fontScale < 360;
  const [range, setRange] = useState(7);
  if (!state.entries.length && !state.habits.some((h) => h.completions.length))
    return (
      <View style={S.stack}>
        <PageTitle title="Insights" subtitle="Patterns from your own progress." />
        <Card>
          <Empty
            icon="chart"
            title="Your progress will show here"
            description="Log a few moments or check off a habit. There’s nothing to measure yet."
            action={<Button onPress={() => go('/activities')}>Explore activities</Button>}
          />
        </Card>
      </View>
    );
  const days = Array.from({ length: range }, (_, i) => shiftedDay(i - range + 1));
  const keys = days.map(dayKey);
  const entries = state.entries.filter((e) => keys.includes(dayKey(e.at)));
  const tracked = entries.filter((e) => !!e.duration);
  const total = sumDuration(tracked);
  const spent = entries
    .filter((e) => e.kind === 'expense')
    .reduce((n, e) => n + (e.amount || 0), 0);
  const checkins = state.habits.reduce(
    (n, h) => n + h.completions.filter((d) => keys.includes(d)).length,
    0,
  );
  const opportunities = state.habits.reduce(
    (n, h) => n + keys.filter((d) => d >= dayKey(h.createdAt)).length,
    0,
  );
  const completion = opportunities ? checkins / opportunities : 0;
  const chartDays =
    range === 7 ? days : Array.from({ length: 4 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const values = chartDays.map((d) => {
    const dates = Array.isArray(d) ? d : [d];
    return (
      sumDuration(tracked.filter((e) => dates.some((date) => dayKey(date) === dayKey(e.at)))) / 3600
    );
  });
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="INSIGHTS & REFLECTION"
        title="Insights"
        subtitle="Patterns from your own progress."
        action={
          <View style={S.wrap}>
            {[7, 28].map((r) => (
              <Chip
                key={r}
                label={`Last ${r} days`}
                selected={range === r}
                onPress={() => setRange(r)}
              />
            ))}
          </View>
        }
      />
      <Button variant="secondary" icon="upload" onPress={() => go('/recap')}>
        Make a share card
      </Button>
      {!!hidden.length && (
        <T size={12} color={C.muted}>
          Locked sections are excluded from these insights.
        </T>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {[
          { label: 'DOCUMENTED TIME', value: duration(total), icon: 'clock' },
          {
            label: 'HABIT CONSISTENCY',
            value: `${Math.round(completion * 100)}%`,
            icon: 'check-circle',
          },
          {
            label: 'MONEY SPENT',
            value: hidden.includes('money') ? 'Locked' : money(spent, state.profile.currency),
            icon: 'wallet',
          },
          { label: 'MOMENTS CAPTURED', value: String(entries.length), icon: 'layers' },
        ].map((s) => (
          <Card
            key={s.label}
            style={{ flex: 1, minWidth: compactStats ? '100%' : 130, padding: 16 }}
          >
            <View style={S.between}>
              <T color={C.muted} size={9}>
                {s.label}
              </T>
              <Icon name={s.icon} size={16} />
            </View>
            <T size={29} weight="600" style={{ marginTop: 14 }}>
              {s.value}
            </T>
          </Card>
        ))}
      </View>
      <View style={{ flexDirection: width > 1100 ? 'row' : 'column', gap: 22 }}>
        <Card style={{ flex: width > 1100 ? 1.5 : undefined }}>
          <SectionTitle
            title="The shape of your days"
            subtitle="Hours of activities, workouts, and games you documented."
          />
          <Bars
            values={values}
            labels={
              range === 7
                ? days.map((d) => d.toLocaleDateString('en-US', { weekday: 'short' }))
                : ['Week 1', 'Week 2', 'Week 3', 'Week 4']
            }
            height={160}
            unit="h"
            active={values.length - 1}
          />
        </Card>
        <Card style={{ flex: width > 1100 ? 1 : undefined }}>
          <SectionTitle
            title="Where your time goes"
            subtitle="A view of your documented activities."
          />
          <View style={{ gap: 20 }}>
            {SPACES.filter((s) => s.id !== 'money').map((s) => {
              const secs = sumDuration(tracked.filter((e) => e.space === s.id));
              return (
                <View key={s.id} style={{ gap: 7 }}>
                  <View style={S.between}>
                    <View style={[S.row, { gap: 8, flexWrap: 'wrap' }]}>
                      <Icon name={s.icon} size={14} />
                      <T size={12}>{s.id[0].toUpperCase() + s.id.slice(1)}</T>
                    </View>
                    <T size={11} color={C.muted}>
                      {duration(secs)}
                    </T>
                  </View>
                  <Progress value={total ? secs / total : 0} />
                </View>
              );
            })}
          </View>
        </Card>
      </View>
      <Card>
        <SectionTitle
          title="Your rhythm, one day at a time"
          subtitle="Every square is a day. Every check-in is a small investment in you."
        />
        <View style={{ flexDirection: 'row', gap: 5, flexWrap: 'wrap' }}>
          {Array.from({ length: 84 }, (_, i) => {
            const d = dayKey(shiftedDay(i - 83));
            const count = state.habits.filter((h) => h.completions.includes(d)).length;
            return (
              <View
                key={d}
                accessibilityLabel={`${d}: ${count} habits completed`}
                style={{
                  width: 21,
                  height: 21,
                  borderRadius: RADIUS.small,
                  backgroundColor:
                    count === 0 ? C.bg : count < 2 ? '#FADBDD' : count < 4 ? '#F58B90' : C.red,
                  borderWidth: 1,
                  borderColor: count ? 'transparent' : C.line,
                }}
              />
            );
          })}
        </View>
        <View style={[S.row, { justifyContent: 'flex-end', gap: 5, marginTop: 15 }]}>
          <T size={9} color={C.muted}>
            Less
          </T>
          {[C.bg, '#FADBDD', '#F58B90', C.red].map((c) => (
            <View
              key={c}
              style={{ width: 11, height: 11, backgroundColor: c, borderRadius: RADIUS.small }}
            />
          ))}
          <T size={9} color={C.muted}>
            More
          </T>
        </View>
      </Card>
      <Card style={{ backgroundColor: C.black, borderColor: C.black }}>
        <View style={[S.between, { flexWrap: 'wrap' }]}>
          <View style={{ flex: 1, minWidth: 240, gap: 8 }}>
            <View style={[S.row, { gap: 8, flexWrap: 'wrap' }]}>
              <Icon name="sparkles" color={C.red} />
              <T color={C.white} size={17} weight="600">
                A moment to reflect.
              </T>
            </View>
            <T size={12} color="#A1A1AB">
              You documented {entries.length} moments and completed {checkins} habits in {range}{' '}
              days. What felt good? What would you like to make more room for?
            </T>
          </View>
          <Button variant="white" onPress={() => go('/journal')} icon="edit">
            Write a reflection
          </Button>
        </View>
      </Card>
    </View>
  );
}
