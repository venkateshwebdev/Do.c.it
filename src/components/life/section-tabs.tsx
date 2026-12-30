import React from 'react';
import { Pressable, ScrollView } from 'react-native';
import { T, useTheme } from './ui';

export function SectionTabs({
  options,
  value,
  onChange,
}: {
  options: readonly (string | { value: string; label: string })[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { C } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, flexShrink: 1 }}
      contentContainerStyle={{ gap: 6, paddingBottom: 2 }}
    >
      {options.map((option) => {
        const item = typeof option === 'string' ? { value: option, label: option } : option;
        const selected = value === item.value;
        return (
          <Pressable
            key={item.value}
            onPress={() => onChange(item.value)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected }}
            style={{
              minHeight: 44,
              paddingHorizontal: 16,
              justifyContent: 'center',
              borderBottomWidth: 2,
              borderBottomColor: selected ? C.red : 'transparent',
            }}
          >
            <T size={12} weight="600" color={selected ? C.ink : C.muted}>
              {item.label}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
