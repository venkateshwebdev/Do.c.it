import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Icon } from './icon';
import { RADIUS } from './radius';
import { T, useTheme } from './ui';

export function LogNumberField({
  label,
  value,
  onChangeText,
  unit,
  icon,
  placeholder = '0',
  presets = [],
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  unit?: string;
  icon?: string;
  placeholder?: string;
  presets?: { label: string; value: string }[];
}) {
  const { C } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 10 }}>
      <View
        style={{
          padding: 16,
          gap: 8,
          backgroundColor: C.bg,
          borderWidth: 1,
          borderColor: focused ? C.red : C.line,
          borderRadius: RADIUS.card,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          {!!icon && <Icon name={icon} size={15} color={C.muted} />}
          <T size={12} color={C.muted} weight="500">
            {label}
          </T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TextInput
            accessibilityLabel={unit ? `${label} (${unit})` : label}
            value={value}
            onChangeText={onChangeText}
            keyboardType="decimal-pad"
            placeholder={placeholder}
            placeholderTextColor={C.subtle}
            selectionColor={C.red}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 48,
              padding: 0,
              fontSize: 32,
              fontWeight: '600',
              letterSpacing: -1,
              fontVariant: ['tabular-nums'],
              color: C.ink,
            }}
          />
          {!!unit && (
            <T size={13} color={C.muted} style={{ maxWidth: '40%' }}>
              {unit}
            </T>
          )}
        </View>
      </View>
      {!!presets.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {presets.map((preset) => (
            <Pressable
              key={preset.value}
              accessibilityRole="button"
              accessibilityLabel={`Set ${label.toLowerCase()} to ${preset.label}`}
              accessibilityState={{ selected: value === preset.value }}
              onPress={() => onChangeText(preset.value)}
              style={({ pressed }) => ({
                flexGrow: 1,
                minHeight: 44,
                paddingVertical: 10,
                paddingHorizontal: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: RADIUS.icon,
                backgroundColor: value === preset.value ? C.redSoft : C.bg,
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <T size={13} weight="600" color={value === preset.value ? C.red : C.muted}>
                {preset.label}
              </T>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export function LogChoiceRow({
  label,
  value,
  icon,
  onPress,
  expanded,
  accessibilityLabel,
}: {
  label: string;
  value: string;
  icon: string;
  onPress: () => void;
  expanded?: boolean;
  accessibilityLabel?: string;
}) {
  const { C } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || `${label}: ${value}`}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        minHeight: 68,
        borderRadius: RADIUS.control,
        backgroundColor: pressed ? C.bg : C.surface,
        borderWidth: 1,
        borderColor: expanded ? C.red : C.line,
      })}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: RADIUS.icon,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: C.redSoft,
        }}
      >
        <Icon name={icon} size={18} color={C.red} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <T size={11} color={C.muted}>
          {label}
        </T>
        <T size={14} weight="600">
          {value}
        </T>
      </View>
      <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={C.muted} />
    </Pressable>
  );
}

export function LogError({ message }: { message: string }) {
  const { C } = useTheme();
  if (!message) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ padding: 12, backgroundColor: C.redSoft, borderRadius: RADIUS.control }}
    >
      <T size={12} color={C.red}>
        {message}
      </T>
    </View>
  );
}
