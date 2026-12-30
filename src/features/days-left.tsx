import { CountdownCard, useCountdowns } from '@/components/life/countdowns';
import { useRouteCommand } from '@/components/life/route-command';
import React, { memo, useCallback, useState } from 'react';
import { AppState, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useLife } from '@/data/store';
import type { LifeHorizon } from '@/data/types';
import {
  horizonDay,
  horizonTimestamp,
  horizonYears,
  lifeProgress,
  lifeYear,
  timeLeft,
} from '@/data/days-left';
import { calendarDate } from '@/data/calendar';
import {
  Button,
  Card,
  Chip,
  IconButton,
  PageTitle,
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { LifeDots, LifeDotLegend } from '@/components/life/life-dots';
import { ProfileBasicsSheet } from '@/components/life/profile-basics';

const number = (n: number) => n.toLocaleString('en-US');
const fullDate = (date: string) =>
  calendarDate(date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

// Only this small component ticks. The dot calendar does not re-render every second.
function LiveCountdown({ horizon }: { horizon: LifeHorizon }) {
  const { S } = useTheme();
  const [now, setNow] = useState<number | null>(null);
  const end = horizonTimestamp(horizon);
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setInterval> | undefined;
      const stop = () => {
        if (timer) clearInterval(timer);
        timer = undefined;
      };
      const tick = () => {
        const value = Date.now();
        setNow(value);
        if (value >= end) stop();
      };
      const start = () => {
        stop();
        tick();
        if (Date.now() < end) timer = setInterval(tick, 1000);
      };
      if (AppState.currentState === 'active' || AppState.currentState === null) start();
      const subscription = AppState.addEventListener('change', (status) =>
        status === 'active' ? start() : stop(),
      );
      return () => {
        stop();
        subscription.remove();
      };
    }, [end]),
  );
  const left = now === null ? null : timeLeft(horizon, now);
  return (
    <Card style={{ gap: 16, backgroundColor: '#19191D', borderColor: '#19191D', padding: 22 }}>
      <T size={11} weight="700" color="#B8B8C0" style={{ letterSpacing: 1.8 }}>
        TIME DOESN’T WAIT
      </T>
      <View style={{ gap: 0 }}>
        <T
          size={58}
          weight="700"
          color="#FF5A65"
          style={{ letterSpacing: -2, fontVariant: ['tabular-nums'] }}
        >
          {left ? number(left.days) : '—'}
        </T>
        <T size={18} weight="600" color="#FFFFFF">
          full days left
        </T>
      </View>
      <T size={12} color="#B8B8C0">
        Until age {horizon.lifespanYears} · {fullDate(horizonDay(horizon))}
      </T>
      <View style={{ borderTopWidth: 1, borderColor: '#38383D', paddingTop: 12, gap: 10 }}>
        {(['hours', 'minutes', 'seconds'] as const).map((unit) => (
          <View key={unit} style={[S.between, { flexWrap: 'wrap' }]}>
            <T
              size={unit === 'seconds' ? 23 : 19}
              weight="600"
              color={unit === 'seconds' ? '#FF5A65' : '#FFFFFF'}
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {left ? number(left[unit]) : '—'}
            </T>
            <T size={12} color="#B8B8C0">
              total {unit} left
            </T>
          </View>
        ))}
      </View>
      <T size={12} color="#B8B8C0">
        {left?.reached
          ? 'You’ve passed your chosen horizon. Today still counts.'
          : 'A personal estimate, never a prediction.'}
      </T>
    </Card>
  );
}

const circle = (x: number, radius = 2.5) =>
  `M ${x - radius} 9 a ${radius} ${radius} 0 1 0 ${radius * 2} 0 a ${radius} ${radius} 0 1 0 ${-radius * 2} 0`;
const YearlyLifeDots = memo(function YearlyLifeDots({
  horizon,
  today,
}: {
  horizon: LifeHorizon;
  today: string;
}) {
  const { C, S } = useTheme();
  const bounds = horizonYears(horizon);
  const currentYear = calendarDate(today).getFullYear();
  const clamp = (year: number) => Math.max(bounds.first, Math.min(bounds.last, year));
  const [year, setYear] = useState(() => clamp(currentYear));
  const months = lifeYear(horizon, year, today);
  const lived = months.flat().filter((d) => d.status === 'lived').length;
  const inRange = months.flat().filter((d) => d.status !== 'outside').length;
  return (
    <View style={{ gap: 16 }}>
      <View style={S.between}>
        <IconButton
          name="chevron-left"
          label="Previous life year"
          onPress={() => setYear(clamp(year - 1))}
        />
        <T size={24} weight="700">
          {year}
        </T>
        <IconButton
          name="chevron-right"
          label="Next life year"
          onPress={() => setYear(clamp(year + 1))}
        />
      </View>
      <View style={[S.wrap, { justifyContent: 'center' }]}>
        {[
          ['Birth year', bounds.first],
          ['This year', clamp(currentYear)],
          ['Horizon year', bounds.last],
        ].map(([label, value]) => (
          <Chip
            key={label}
            label={String(label)}
            selected={year === value}
            onPress={() => setYear(Number(value))}
          />
        ))}
      </View>
      <View style={{ gap: 5 }}>
        {months.map((days, month) => {
          const completed = days.filter((d) => d.status === 'lived').length;
          const planned = days.filter((d) => d.status !== 'outside').length;
          const name = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'short' });
          const paths = { lived: '', remaining: '', today: '' };
          days.forEach((d, index) => {
            if (d.status !== 'outside')
              paths[d.status] += circle(6 + index * 8, d.status === 'today' ? 3.3 : 2.5);
          });
          return (
            <View
              key={month}
              accessible
              accessibilityLabel={`${name} ${year}: ${completed} of ${planned} days lived${days.some((d) => d.status === 'today') ? ', includes today' : ''}`}
              style={[S.row, { gap: 8, minHeight: 22 }]}
            >
              <T size={10} color={planned ? C.muted : C.subtle} style={{ width: 30 }}>
                {name}
              </T>
              <View style={{ flex: 1 }} pointerEvents="none">
                <Svg width="100%" height={20} viewBox="0 0 252 18" aria-hidden={true}>
                  <Path d={paths.lived} fill={C.red} />
                  <Path d={paths.remaining} fill="none" stroke={C.subtle} strokeWidth={0.9} />
                  <Path d={paths.today} fill={C.redSoft} stroke={C.red} strokeWidth={1.2} />
                </Svg>
              </View>
            </View>
          );
        })}
      </View>
      <T size={12} color={C.red}>
        {lived.toLocaleString()} of {inRange.toLocaleString()} days lived in {year}
      </T>
      <LifeDotLegend />
      <T size={11} color={C.muted}>
        Red dots mark completed dates. Today stays outlined until midnight.
      </T>
    </View>
  );
});

export default function DaysLeft() {
  const { C, S } = useTheme();
  const { state, today } = useLife();
  const openCountdown = useCountdowns();
  const [setup, setSetup] = useState(false);
  const [yearly, setYearly] = useState(false);
  const openYearly = useCallback(() => setYearly(true), []);
  const openSetup = useCallback(() => setSetup(true), []);
  useRouteCommand({
    setup: openSetup,
    yearly: () => (state.profile.lifeHorizon ? setYearly(true) : setSetup(true)),
    countdown: () => openCountdown({ kind: 'edit' }),
    'countdown-chart': (id) => {
      const countdown = state.countdowns.find((c) => c.id === id);
      if (countdown) openCountdown({ kind: 'chart', countdown });
    },
  });
  const horizon = state.profile.lifeHorizon;
  const progress = horizon ? lifeProgress(horizon, today) : null;
  return (
    <View style={S.stack}>
      <PageTitle
        title="What's left"
        subtitle="Make the days count."
        headerSecondaryAction={
          horizon ? { icon: 'clock', label: 'Edit life horizon', onPress: openSetup } : undefined
        }
      />
      {horizon && progress ? (
        <>
          <LiveCountdown horizon={horizon} />
          <Card style={{ gap: 12 }}>
            <View style={S.between}>
              <T size={13} weight="600">
                {number(progress.daysLived)} days lived
              </T>
              <T size={12} color={C.red}>
                {(progress.fraction * 100).toFixed(1)}%
              </T>
            </View>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Chosen lifespan elapsed"
              accessibilityValue={{ min: 0, max: 100, now: Math.round(progress.fraction * 100) }}
              style={{ height: 5, backgroundColor: C.line, borderRadius: 0, overflow: 'hidden' }}
            >
              <View
                style={{
                  height: '100%',
                  width: `${progress.fraction * 100}%`,
                  backgroundColor: C.red,
                }}
              />
            </View>
            <T size={12} color={C.muted}>
              Born {fullDate(horizon.birthDate)} · {number(progress.totalDays)} days in your chosen
              horizon.
            </T>
          </Card>
          <LifeDots
            key={`${horizon.birthDate}:${horizon.lifespanYears}`}
            horizon={horizon}
            today={today}
            onOpenYearly={openYearly}
          />
          <Button variant="ghost" onPress={() => setSetup(true)}>
            Edit birthday & horizon
          </Button>
        </>
      ) : (
        <Card style={{ gap: 20, paddingVertical: 26 }}>
          <T size={12} weight="700" color={C.red} style={{ letterSpacing: 2 }}>
            {"WHAT'S LEFT"}
          </T>
          <T size={34} weight="700" style={{ letterSpacing: -1 }}>
            Your time.{'\n'}In perspective.
          </T>
          <T color={C.muted}>
            Add your birthday. Choose a lifespan up to 88 years. Watch the time left and see every
            day you’ve already lived in red.
          </T>
          <Button icon="clock" onPress={() => setSetup(true)}>
            {"Set up What's left"}
          </Button>
          <T size={12} color={C.muted}>
            Your estimate stays in your profile on this device.
          </T>
        </Card>
      )}
      <View style={{ gap: 16 }}>
        <T size={18} weight="700">
          Your countdowns
        </T>
        <T size={13} color={C.muted}>
          Goals, milestones, or your life horizon. Reuse a card on any page.
        </T>
        <Button icon="plus" variant="secondary" onPress={() => openCountdown({ kind: 'edit' })}>
          Create a countdown
        </Button>
        {(state.countdowns || []).map((countdown) => (
          <CountdownCard key={countdown.id} countdown={countdown} />
        ))}
      </View>
      <Sheet
        visible={yearly && !!horizon}
        title="Your life by year"
        subtitle="One dot. One day."
        onClose={() => setYearly(false)}
      >
        {horizon && (
          <YearlyLifeDots
            key={`${horizon.birthDate}:${horizon.lifespanYears}`}
            horizon={horizon}
            today={today}
          />
        )}
      </Sheet>
      {setup && <ProfileBasicsSheet onClose={() => setSetup(false)} />}
    </View>
  );
}
