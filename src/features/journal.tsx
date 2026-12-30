import { RADIUS } from '@/components/life/radius';
import React, { useCallback } from 'react';
import { View, Pressable, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import { dayKey, duration } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  Empty,
  PageTitle,
  Progress,
  SectionTitle,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { useGo, useQuickLog } from '@/components/life/shell';
export default function Journal() {
  const { C, S } = useTheme();
  const go = useGo();
  const { state, addEntry } = useLife();
  const log = useQuickLog();
  const reflect = useCallback(() => log('journal'), [log]);
  const { width } = useWindowDimensions();
  const today = state.entries.filter((e) => dayKey(e.at) === dayKey());
  const water = today.filter((e) => e.kind === 'water').reduce((s, e) => s + (e.amount || 0), 0);
  const sleep = today.filter((e) => e.kind === 'sleep').reduce((s, e) => s + (e.duration || 0), 0);
  const journals = state.entries
    .filter((e) => e.kind === 'journal')
    .sort((a, b) => b.at.localeCompare(a.at));
  const mood = today.filter((e) => e.mood).sort((a, b) => b.at.localeCompare(a.at))[0]?.mood;
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="JOURNAL & WELLBEING"
        title="Wellbeing"
        subtitle="Mood, water, sleep, and your journal."
        headerAction={{ icon: 'edit', label: 'Write a reflection', onPress: reflect }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        <Card style={{ flex: 1, minWidth: 230, gap: 17 }}>
          <View style={S.between}>
            <T size={14} weight="600">
              How are you, really?
            </T>
            <Icon name="smile" color={C.red} />
          </View>
          <T size={11} color={C.muted}>
            There’s no right answer. Just yours.
          </T>
          <View style={[S.row, { justifyContent: 'space-between', gap: 5 }]}>
            {['Rough', 'Low', 'Okay', 'Good', 'Great'].map((label, i) => (
              <Pressable
                key={label}
                accessibilityLabel={`Feeling ${label}`}
                onPress={() =>
                  addEntry({
                    kind: 'journal',
                    title: 'A little check-in',
                    at: new Date().toISOString(),
                    space: 'personal',
                    mood: i + 1,
                  })
                }
                style={{ alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}
              >
                <View
                  style={{
                    height: 40,
                    width: 40,
                    borderRadius: RADIUS.control,
                    backgroundColor: mood === i + 1 ? C.red : C.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderColor: C.line,
                    borderWidth: 1,
                  }}
                >
                  <T size={17} color={mood === i + 1 ? C.white : C.muted}>
                    {['☹', '−', '·', '⌣', '♡'][i]}
                  </T>
                </View>
                <T size={9} color={mood === i + 1 ? C.red : C.muted}>
                  {label}
                </T>
              </Pressable>
            ))}
          </View>
        </Card>
        <Card style={{ flex: 1, minWidth: 230, gap: 15 }}>
          <View style={S.between}>
            <T size={14} weight="600">
              A sip at a time
            </T>
            <Icon name="drop" color={C.red} />
          </View>
          <T size={30} weight="600">
            {(water / 1000).toFixed(2)}
            <T size={13} color={C.muted}>
              {' '}
              / 2.5 L
            </T>
          </T>
          <Progress value={water / 2500} />
          <View style={[S.row, { gap: 8, flexWrap: 'wrap' }]}>
            <Button
              small
              variant="secondary"
              onPress={() =>
                addEntry({
                  kind: 'water',
                  title: 'Water break',
                  space: 'health',
                  at: new Date().toISOString(),
                  amount: 250,
                })
              }
              icon="plus"
            >
              250 ml
            </Button>
            <Button small variant="ghost" onPress={() => log('water')}>
              Custom amount
            </Button>
          </View>
        </Card>
        <Card
          style={{
            flex: 1,
            minWidth: 230,
            gap: 15,
            backgroundColor: C.black,
            borderColor: C.black,
          }}
        >
          <View style={S.between}>
            <T size={14} weight="600" color={C.white}>
              Rest is productive, too.
            </T>
            <Icon name="moon" color={C.red} />
          </View>
          <T size={30} weight="600" color={C.white}>
            {sleep ? duration(sleep) : 'Not logged'}
          </T>
          <T size={11} color="#A3A3AC">
            Your sleep, documented for today.
          </T>
          <Button
            small
            variant="white"
            icon="plus"
            style={{ alignSelf: 'flex-start' }}
            onPress={() => log('sleep')}
          >
            Log sleep
          </Button>
        </Card>
      </View>
      <View style={{ flexDirection: width > 1100 ? 'row' : 'column', gap: 22 }}>
        <View style={{ flex: width > 1100 ? 1.6 : undefined, gap: 18 }}>
          <SectionTitle
            title="Pages from your life"
            subtitle="A record of the things you don’t want to forget."
          />
          {journals.slice(0, 12).map((e) => (
            <Pressable key={e.id} onPress={() => go(`/timeline?entry=${e.id}`)}>
              <Card style={{ gap: 14 }}>
                <View style={S.between}>
                  <T size={10} color={C.muted} weight="500">
                    {new Date(e.at)
                      .toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                      })
                      .toUpperCase()}
                  </T>
                  {!!e.mood && (
                    <Badge red>{['Rough', 'Low', 'Okay', 'Good', 'Great'][e.mood - 1]}</Badge>
                  )}
                </View>
                <T size={22} weight="600">
                  {e.title}
                </T>
                {!!e.notes && (
                  <T color={C.muted} size={13} lines={5} style={{ lineHeight: 23 }}>
                    {e.notes}
                  </T>
                )}
                <View style={S.between}>
                  <T size={10} color={C.subtle}>
                    A moment for yourself
                  </T>
                  <Icon name="arrow-up-right" size={14} />
                </View>
              </Card>
            </Pressable>
          ))}
          {!journals.length && (
            <Card>
              <Empty
                icon="book"
                title="Your first page is waiting."
                description="You don’t have to have the right words. Start with how your day felt."
                action={<Button onPress={() => log('journal')}>Write a little</Button>}
              />
            </Card>
          )}
        </View>
        <View style={{ flex: width > 1100 ? 1 : undefined, gap: 20 }}>
          <Card style={{ backgroundColor: C.redSoft, borderColor: C.line, gap: 20 }}>
            <Icon name="sun" color={C.red} size={20} />
            <T size={10} weight="600" color={C.red} style={{ letterSpacing: 1.3 }}>
              A THOUGHT TO START WITH
            </T>
            <T size={24} weight="500" style={{ lineHeight: 34, letterSpacing: -0.7 }}>
              What’s one small thing that made today a little better?
            </T>
            <T size={12} color={C.muted}>
              It could be the coffee. The conversation. Or simply making it through.
            </T>
            <Button variant="white" onPress={() => log('journal')} icon="edit">
              Sit with this for a minute
            </Button>
          </Card>
          <Card style={{ gap: 12 }}>
            <Icon name="lock" size={16} />
            <T size={14} weight="600">
              Just for you.
            </T>
            <T size={12} color={C.muted}>
              Your reflections stay on this device. You choose what to keep, what to export, and
              what to let go.
            </T>
          </Card>
        </View>
      </View>
    </View>
  );
}
