import { SectionRecapLink } from '@/components/life/section-recap-link';
import { RADIUS } from '@/components/life/radius';
import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useLife, useNow } from '@/data/store';
import { clockTime, dayKey, duration, shiftedDay, sumDuration, timerSeconds } from '@/lib/format';
import {
  Button,
  Card,
  Chip,
  Field,
  PageTitle,
  SectionTitle,
  T,
  useTheme,
} from '@/components/life/ui';
import { Ring, Bars } from '@/components/life/charts';
import { Icon } from '@/components/life/icon';
import { ActivityRow } from './dashboard';
import type { Space } from '@/data/types';
export default function Focus() {
  const { C, S } = useTheme();
  const { state, startTimer, pauseTimer, finishTimer, notify } = useLife();
  const now = useNow();
  const { width } = useWindowDimensions();
  const [title, setTitle] = useState('A little focused work');
  const [minutes, setMinutes] = useState('25');
  const [space, setSpace] = useState<Space>('work');
  const seconds = timerSeconds(state.timer, now);
  const target = (state.timer?.targetMinutes || Number(minutes) || 25) * 60;
  const remaining = Math.max(0, target - seconds);
  const sessions = state.entries
    .filter((e) => e.kind === 'activity' && e.space === 'work')
    .sort((a, b) => b.at.localeCompare(a.at));
  const today = sessions.filter((e) => dayKey(e.at) === dayKey());
  const days = Array.from({ length: 7 }, (_, i) => shiftedDay(i - 6));
  return (
    <View style={S.stack}>
      <PageTitle eyebrow="WORK & FOCUS" title="Focus" subtitle="Make time for one thing." />
      <SectionRecapLink section="focus" label="Make a Focus card" />
      <View style={{ flexDirection: width > 1100 ? 'row' : 'column', gap: 24 }}>
        <Card style={{ flex: width > 1100 ? 1.3 : undefined, padding: 18 }}>
          <View style={{ alignItems: 'center', gap: 22 }}>
            <View style={[S.row, { gap: 7 }]}>
              <View style={{ width: 6, height: 6, backgroundColor: C.red, borderRadius: 0 }} />
              <T size={10} weight="600" color={C.muted} style={{ letterSpacing: 1.4 }}>
                {state.timer
                  ? state.timer.paused
                    ? 'TAKE A BREATH'
                    : remaining === 0
                      ? 'INTENTION COMPLETE'
                      : 'IN YOUR FOCUS ZONE'
                  : 'A MOMENT TO BEGIN'}
              </T>
            </View>
            <Ring size={Math.min(220, width - 140)} stroke={8} progress={seconds / target}>
              <T
                size={width < 360 ? 32 : 40}
                weight="500"
                style={{ fontVariant: ['tabular-nums'], letterSpacing: -1.8 }}
              >
                {clockTime(state.timer ? seconds : 0)}
              </T>
              <T size={12} color={C.muted}>
                {state.timer
                  ? `${duration(remaining)} left in your intention`
                  : 'Your time, well spent.'}
              </T>
            </Ring>
            {state.timer ? (
              <>
                <T size={18} weight="600" style={{ textAlign: 'center' }}>
                  {state.timer.title}
                </T>
                <View style={[S.row, { gap: 10 }]}>
                  <Button
                    variant="secondary"
                    icon={state.timer.paused ? 'play' : 'pause'}
                    onPress={pauseTimer}
                  >
                    {state.timer.paused ? 'Resume' : 'Pause'}
                  </Button>
                  <Button icon="check" onPress={finishTimer}>
                    Finish & save
                  </Button>
                </View>
                <T size={11} color={C.muted} style={{ textAlign: 'center' }}>
                  Go live your life. Your timer keeps going when you leave.
                </T>
              </>
            ) : (
              <View style={{ width: '100%', gap: 18 }}>
                <Field
                  label="What are you making time for?"
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Name your focus session"
                />
                <View style={[S.row, { gap: 8, flexWrap: 'wrap' }]}>
                  {['25', '50', '90'].map((m) => (
                    <Chip
                      key={m}
                      label={`${m} min`}
                      selected={minutes === m}
                      onPress={() => setMinutes(m)}
                    />
                  ))}
                  <View style={{ width: 86 }}>
                    <Field
                      accessibilityLabel="Custom focus minutes"
                      placeholder="Custom"
                      keyboardType="numeric"
                      value={minutes}
                      onChangeText={setMinutes}
                    />
                  </View>
                </View>
                <View style={S.wrap}>
                  {(['work', 'learning', 'personal', 'gaming'] as Space[]).map((s) => (
                    <Chip
                      key={s}
                      label={s[0].toUpperCase() + s.slice(1)}
                      selected={space === s}
                      onPress={() => setSpace(s)}
                    />
                  ))}
                </View>
                <Button
                  icon="play"
                  onPress={() => {
                    if (
                      !title.trim() ||
                      !Number.isFinite(Number(minutes)) ||
                      Number(minutes) < 1 ||
                      Number(minutes) > 1440
                    )
                      return notify('Add a title and an intention from 1 to 1,440 minutes.');
                    startTimer(title.trim(), space, Number(minutes));
                  }}
                >
                  Let’s focus
                </Button>
              </View>
            )}
          </View>
        </Card>
        <View style={{ flex: width > 1100 ? 1 : undefined, gap: 20 }}>
          <View style={[S.row, { gap: 14 }]}>
            <Card style={S.flex}>
              <T color={C.muted} size={10}>
                FOCUS TODAY
              </T>
              <T size={28} weight="600" style={{ marginTop: 10 }}>
                {duration(sumDuration(today))}
              </T>
              <T size={10} color={C.muted}>
                {today.length} completed sessions
              </T>
            </Card>
            <Card style={S.flex}>
              <T color={C.muted} size={10}>
                YOUR INTENTION
              </T>
              <T size={28} weight="600" style={{ marginTop: 10 }}>
                {state.profile.focusGoal}h
              </T>
              <T size={10} color={C.muted}>
                a little deeper, every day
              </T>
            </Card>
          </View>
          <Card>
            <SectionTitle
              title="Your focus rhythm"
              subtitle="Hours of deep work over the last seven days."
            />
            <Bars
              values={days.map(
                (d) => sumDuration(sessions.filter((e) => dayKey(e.at) === dayKey(d))) / 3600,
              )}
              labels={days.map((d) => d.toLocaleDateString('en-US', { weekday: 'short' }))}
              active={6}
            />
          </Card>
          <View
            style={{ backgroundColor: C.redSoft, borderRadius: RADIUS.card, padding: 22, gap: 10 }}
          >
            <Icon name="leaf" color={C.red} />
            <T size={14} weight="500">
              Rest is part of the work.
            </T>
            <T size={12} color={C.muted}>
              Between sessions, step away. Stretch, get some water, and let your mind wander.
            </T>
          </View>
        </View>
      </View>
      <Card>
        <SectionTitle
          title="Work you’ve made time for"
          subtitle="Finished focus sessions become part of your story."
        />
        {sessions.slice(0, 8).map((e, i, arr) => (
          <ActivityRow key={e.id} entry={e} last={i === arr.length - 1} />
        ))}
        {!sessions.length && <T color={C.muted}>Your first session is waiting to happen.</T>}
      </Card>
    </View>
  );
}
