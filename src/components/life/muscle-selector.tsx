import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { MUSCLE_TARGETS, muscleLabel } from '@/data/muscles';
import { Field, T, useTheme } from './ui';
import { Icon } from './icon';

// Large text rows provide an accessible alternative to small regions on the 3D model.
export function MuscleSelector({
  selected,
  onSelect,
}: {
  selected: string[];
  onSelect: (id: string) => void;
}) {
  const { C, S } = useTheme();
  const [query, setQuery] = useState('');
  const muscles = MUSCLE_TARGETS.filter((m) =>
    `${m.gymName} ${m.name} ${m.group} ${m.location}`
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  return (
    <View style={{ gap: 8 }}>
      <Field placeholder="Search muscles or body areas…" value={query} onChangeText={setQuery} />
      {muscles.map((m) => (
        <Pressable
          key={m.id}
          accessibilityRole="button"
          accessibilityLabel={`Choose ${muscleLabel(m.id)}`}
          accessibilityState={{ selected: selected.includes(m.id) }}
          onPress={() => onSelect(m.id)}
          style={[
            S.between,
            { minHeight: 54, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
          ]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <T weight="600" size={14} color={selected.includes(m.id) ? C.red : C.ink}>
              {m.gymName}
            </T>
            <T size={11} color={C.muted}>
              {m.gymName === m.name ? m.location : `(${m.name})`}
            </T>
          </View>
          <Icon
            name={selected.includes(m.id) ? 'check-circle' : 'plus'}
            color={selected.includes(m.id) ? C.red : C.muted}
            size={18}
          />
        </Pressable>
      ))}
      {!muscles.length && (
        <T color={C.muted}>No matching muscles. Try a body area such as shoulder or calf.</T>
      )}
    </View>
  );
}
