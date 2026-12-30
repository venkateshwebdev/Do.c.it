import React, { useCallback, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useLife } from '@/data/store';
import {
  defaultTabs,
  describePin,
  movePin,
  replacePin,
  tabBarItems,
  tabOptions,
  visibleTabs,
} from '@/data/navigation';
import {
  Button,
  Card,
  Field,
  IconButton,
  PageTitle,
  SectionTitle,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon, ICON_METRICS } from '@/components/life/icon';

export default function CustomizeTabs() {
  const { C, S } = useTheme();
  const { state, update, notify } = useLife();
  const { target } = useLocalSearchParams<{ target?: string }>();
  const [tabs, setTabs] = useState(() => visibleTabs(state.navigation.tabs, state.trackers));
  const [slot, setSlot] = useState(0);
  const [filter, setFilter] = useState('');
  const options = tabOptions(state.trackers);
  const selected = describePin(tabs[slot], state.trackers)!;
  const save = useCallback(() => {
    update((s) => ({
      ...s,
      navigation: { tabs: tabs.map((pin) => ({ ...pin, label: pin.label?.trim() || undefined })) },
    }));
    notify('Your tabs are ready.');
    router.dismissTo(Platform.OS === 'web' ? '/more' : '/(tabs)/more');
  }, [tabs, update, notify]);
  const move = (delta: number) => {
    setTabs(movePin(tabs, slot, delta));
    setSlot(slot + delta);
  };
  return (
    <View style={S.stack}>
      <PageTitle
        title="Your tabs"
        subtitle="Choose three favorites. Log stays in the center."
        headerAction={{ icon: 'check', label: 'Save tabs', onPress: save }}
      />
      <Card style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {tabBarItems(tabs, state.trackers).map((item, index) => (
            <View key={item.target} style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 8 }}>
              <View style={{ minHeight: 40, justifyContent: 'center' }}>
                <Icon
                  name={item.icon}
                  size={ICON_METRICS.tabSize}
                  color={index === [0, 1, 3][slot] ? C.red : C.muted}
                />
              </View>
              <T size={10} lines={1} color={C.muted}>
                {item.label}
              </T>
            </View>
          ))}
        </View>
        <T size={12} color={C.muted}>
          Log and More are fixed. Tap a favorite below to change it.
        </T>
      </Card>
      <View style={{ gap: 10 }}>
        {tabs.map((pin, index) => {
          const item = describePin(pin, state.trackers)!;
          return (
            <Pressable
              key={pin.target}
              accessibilityRole="button"
              accessibilityLabel={`Customize ${item.label}`}
              accessibilityState={{ selected: index === slot }}
              onPress={() => {
                setSlot(index);
                setFilter('');
              }}
              style={[
                S.card,
                S.row,
                { padding: 16, gap: 12, borderColor: index === slot ? C.red : C.line },
              ]}
            >
              <Icon name={item.icon} size={24} color={index === slot ? C.red : C.muted} />
              <T weight="600" style={{ flex: 1 }}>
                {item.label}
              </T>
              <Icon
                name={index === slot ? 'check-circle' : 'chevron-right'}
                color={index === slot ? C.red : C.muted}
              />
            </Pressable>
          );
        })}
      </View>
      <Card style={{ gap: 12 }}>
        <View style={S.between}>
          <T weight="600">{selected.label}</T>
          <View style={S.row}>
            {slot > 0 && (
              <IconButton name="chevron-left" label="Move favorite left" onPress={() => move(-1)} />
            )}
            {slot < 2 && (
              <IconButton
                name="chevron-right"
                label="Move favorite right"
                onPress={() => move(1)}
              />
            )}
          </View>
        </View>
        <Field
          label="Tab label"
          maxLength={16}
          value={
            tabs[slot].label ?? options.find((o) => o.target === tabs[slot].target)?.label ?? ''
          }
          onChangeText={(label) =>
            setTabs(tabs.map((pin, index) => (index === slot ? { ...pin, label } : pin)))
          }
        />
      </Card>
      <View style={{ gap: 12 }}>
        <SectionTitle title="Choose a section" subtitle="Pick what opens from this tab." />
        <Field placeholder="Find Gym, Swimming, Money…" value={filter} onChangeText={setFilter} />
        <Card style={{ paddingVertical: 4 }}>
          {options
            .filter((option) => option.label.toLowerCase().includes(filter.toLowerCase()))
            .sort((a, b) => Number(b.target === target) - Number(a.target === target))
            .map((option) => (
              <Pressable
                key={option.target}
                accessibilityRole="button"
                accessibilityLabel={`Use ${option.label} for favorite ${slot + 1}`}
                accessibilityState={{ selected: option.target === tabs[slot].target }}
                onPress={() => setTabs(replacePin(tabs, slot, option.target))}
                style={[S.row, { gap: 12, paddingVertical: 14 }]}
              >
                <Icon name={option.icon} size={22} color={C.red} />
                <T style={{ flex: 1 }}>{option.label}</T>
                {option.target === tabs[slot].target && <Icon name="check" color={C.red} />}
              </Pressable>
            ))}
        </Card>
      </View>
      <Button
        variant="secondary"
        onPress={() => {
          setTabs(defaultTabs());
          setSlot(0);
        }}
      >
        Reset favorites
      </Button>
      <Button icon="check" onPress={save}>
        Save tabs
      </Button>
    </View>
  );
}
