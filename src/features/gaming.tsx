import { SectionRecapLink } from '@/components/life/section-recap-link';
import { RADIUS } from '@/components/life/radius';
import React, { useCallback } from 'react';
import { View, Pressable } from 'react-native';
import { useLife } from '@/data/store';
import { duration, sumDuration } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  Empty,
  PageTitle,
  SectionTitle,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { useGo, useQuickLog } from '@/components/life/shell';
export default function Gaming() {
  const { C, S } = useTheme();
  const go = useGo();
  const { state, startTimer } = useLife();
  const log = useQuickLog();
  const logSession = useCallback(() => log('game'), [log]);
  const games = state.entries.filter((e) => e.kind === 'game');
  const named = [...new Set(games.map((g) => g.title))];
  const wins = games.filter((g) => g.category === 'Win').length;
  const ranked = games.filter((g) => ['Win', 'Loss', 'Draw'].includes(g.category || '')).length;
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="GAMES & DOWNTIME"
        title="Games"
        subtitle="Your games and play sessions."
        headerAction={{ icon: 'plus', label: 'Log a session', onPress: logSession }}
      />
      <SectionRecapLink section="gaming" label="Make a Games card" />
      {!!games.length && (
        <Card>
          <View style={[S.row, { gap: 12 }]}>
            {[
              { label: 'Playtime', value: duration(sumDuration(games)) },
              { label: 'Sessions', value: String(games.length) },
              { label: 'Win rate', value: ranked ? `${Math.round((wins / ranked) * 100)}%` : '—' },
            ].map((s) => (
              <View key={s.label} style={{ flex: 1, gap: 5 }}>
                <T size={12} color={C.muted}>
                  {s.label}
                </T>
                <T size={22} weight="600">
                  {s.value}
                </T>
              </View>
            ))}
          </View>
        </Card>
      )}
      <SectionTitle title="Your game shelf" subtitle="Built from the sessions you log." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        {named.map((name) => {
          const sessions = games.filter((g) => g.title === name);
          return (
            <Card key={name} style={{ flexGrow: 1, flexBasis: '100%', minWidth: 250, gap: 16 }}>
              <View
                style={{
                  height: 84,
                  backgroundColor: '#252529',
                  borderRadius: RADIUS.control,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="game" size={28} color={C.red} />
              </View>
              <View style={S.between}>
                <T size={22} weight="600">
                  {name}
                </T>
                <Badge>{sessions.length} sessions</Badge>
              </View>
              <T size={12} color={C.muted}>
                {duration(sumDuration(sessions))} played ·{' '}
                {sessions.filter((s) => s.category === 'Win').length} wins
              </T>
              <Button
                small
                variant="secondary"
                icon="play"
                onPress={() => {
                  startTimer(name, 'gaming', 60);
                  go('/focus');
                }}
              >
                Start a play timer
              </Button>
            </Card>
          );
        })}
      </View>
      {!named.length && (
        <Card>
          <Empty
            icon="game"
            title="What are you playing?"
            description="Log your first session to start your game shelf."
            action={<Button onPress={() => log('game')}>Add a game session</Button>}
          />
        </Card>
      )}
      <Card>
        <SectionTitle title="Recent play sessions" />
        {games
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, 12)
          .map((g) => (
            <Pressable
              key={g.id}
              onPress={() => go(`/timeline?entry=${g.id}`)}
              style={[
                S.between,
                { paddingVertical: 18, borderBottomWidth: 1, borderColor: C.line },
              ]}
            >
              <View>
                <T size={14} weight="600">
                  {g.title}
                </T>
                <T size={11} color={C.muted}>
                  {new Date(g.at).toLocaleDateString()} · {g.notes || 'Time well spent.'}
                </T>
              </View>
              <Badge red={g.category === 'Win'}>{g.category || 'Played'}</Badge>
              <T size={13} weight="500">
                {duration(g.duration || 0)}
              </T>
            </Pressable>
          ))}
      </Card>
    </View>
  );
}
