import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useLife } from '@/data/store';
import { defaultGuilt, guiltBoard, guiltRoast, guiltStats } from '@/data/guilt';
import { useGo } from './shell';
import { Icon } from './icon';
import { RADIUS } from './radius';
import { T, useTheme } from './ui';

export function GuiltPreview() {
  const { state, today } = useLife();
  const { C, S } = useTheme();
  const go = useGo();
  const settings = state.guilt || defaultGuilt();
  const stats = useMemo(
    () => (settings.showOnToday ? guiltStats(state, today, today) : null),
    [state, today, settings.showOnToday],
  );
  if (!stats) return null;
  const metric = stats.metrics.find((m) => m.id === settings.metric) || stats.metrics[0];
  const roast = guiltRoast(metric, guiltBoard(state, stats, metric), settings.tone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Hall of Guilt"
      onPress={() => go('/guilt')}
      style={({ pressed }) => [S.card, { gap: 12, opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={S.between}>
        <View style={[S.row, { gap: 8, flex: 1 }]}>
          <Icon name="flame" size={17} color={C.red} />
          <T size={10} color={C.muted} weight="600" style={{ letterSpacing: 1.4 }}>
            HALL OF GUILT
          </T>
        </View>
        <Icon name="arrow-up-right" size={17} color={C.red} />
      </View>
      <T size={20} weight="700" style={{ letterSpacing: -0.5 }}>
        {roast.title}
      </T>
      <View style={[S.between, { flexWrap: 'wrap', gap: 8 }]}>
        <T size={12} color={C.muted}>
          {metric.name} · {metric.current.toLocaleString()} {metric.unit} logged
        </T>
        <View
          style={{
            backgroundColor: C.redSoft,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: RADIUS.small,
          }}
        >
          <T size={10} color={C.red} weight="600">
            Face the receipts
          </T>
        </View>
      </View>
    </Pressable>
  );
}
