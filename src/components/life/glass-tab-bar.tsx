import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Icon, ICON_METRICS } from './icon';
import { tabIconAssets } from './tab-icon-assets';
import { useTheme } from './ui';

type Item = { target: string; label: string; icon: string; path: string };

// Height of the floating capsule; content and overlays reserve this plus the gap.
export const GLASS_BAR_HEIGHT = 62;
export const GLASS_BAR_GAP = 12;
const PAD = 6;
const PILL_HEIGHT = GLASS_BAR_HEIGHT - PAD * 2;
// Close to the iOS tab bar: quick, lightly damped, no visible overshoot wobble.
const SPRING = { damping: 20, stiffness: 260, mass: 0.9 };

// Web-only CSS that React Native's style types do not declare.
const web = (style: Record<string, string>) => style as unknown as ViewStyle;

// Mobile-web counterpart of the native iOS tab bar: a floating, translucent
// capsule with icon-only items. The selection pill glides between tabs and
// briefly stretches while it travels, and Log stays centred with its original
// (untinted) artwork.
export function GlassTabBar({
  items,
  path,
  bottomInset,
  onSelect,
}: {
  items: Item[];
  path: string;
  bottomInset: number;
  onSelect: (item: Item) => void;
}) {
  const { C, isDark } = useTheme();
  const [width, setWidth] = useState(0);
  // onLayout width includes the 1px border on each side.
  const slot = width > 0 ? (width - 2 - PAD * 2) / items.length : 0;
  const index = items.findIndex((item) => item.target !== 'log' && item.path === path);

  const x = useSharedValue(0);
  const stretch = useSharedValue(1);
  const visible = useSharedValue(0);
  const placed = useRef(false);

  useEffect(() => {
    if (!slot) return;
    if (index < 0) {
      visible.set(withTiming(0, { duration: 160 }));
      return;
    }
    const target = index * slot;
    if (!placed.current) {
      // First layout: appear in place without sliding in from the left edge.
      x.set(target);
      visible.set(1);
      placed.current = true;
      return;
    }
    if (Math.abs(x.get() - target) > 1) {
      stretch.set(withSequence(withTiming(1.18, { duration: 110 }), withSpring(1, SPRING)));
    }
    // Clamp so the pill settles exactly on the end slots instead of overshooting.
    x.set(withSpring(target, { ...SPRING, overshootClamping: true }));
    visible.set(withTiming(1, { duration: 160 }));
  }, [index, slot, x, stretch, visible]);

  const count = items.length;
  const pillStyle = useAnimatedStyle(() => {
    // Scaling grows the pill from its centre; shift it so the stretched
    // edges never pass the first or last slot.
    const extra = (slot * (stretch.get() - 1)) / 2;
    const max = (count - 1) * slot;
    const tx = Math.min(Math.max(x.get(), extra), max - extra);
    return {
      opacity: visible.get(),
      transform: [{ translateX: tx }, { scaleX: stretch.get() }, { scaleY: 2 - stretch.get() }],
    };
  }, [slot, count]);

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: Math.max(bottomInset, GLASS_BAR_GAP),
        alignItems: 'center',
        paddingHorizontal: 20,
      }}
    >
      <View
        accessibilityRole="tablist"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[
          {
            width: '100%',
            maxWidth: 440,
            height: GLASS_BAR_HEIGHT,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: PAD,
            borderRadius: GLASS_BAR_HEIGHT / 2,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.7)',
            backgroundColor: isDark ? 'rgba(30,30,34,0.55)' : 'rgba(255,255,255,0.6)',
          },
          web({
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            boxShadow: isDark
              ? '0 8px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)'
              : '0 8px 32px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.9)',
          }),
        ]}
      >
        {slot > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: PAD,
                top: (GLASS_BAR_HEIGHT - 2 - PILL_HEIGHT) / 2,
                width: slot,
                height: PILL_HEIGHT,
                borderRadius: PILL_HEIGHT / 2,
                backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
              },
              pillStyle,
            ]}
          />
        )}
        {items.map((item, i) => (
          <TabButton
            key={item.target}
            item={item}
            selected={i === index}
            activeColor={C.red}
            idleColor={C.muted}
            onPress={() => onSelect(item)}
          />
        ))}
      </View>
    </View>
  );
}

function TabButton({
  item,
  selected,
  activeColor,
  idleColor,
  onPress,
}: {
  item: Item;
  selected: boolean;
  activeColor: string;
  idleColor: string;
  onPress: () => void;
}) {
  const log = item.target === 'log';
  const on = useSharedValue(selected ? 1 : 0);
  const press = useSharedValue(1);
  useEffect(() => {
    on.set(withTiming(selected ? 1 : 0, { duration: 220 }));
  }, [selected, on]);

  // Two stacked icons cross-fade, so the tint eases instead of snapping.
  const activeStyle = useAnimatedStyle(() => ({ opacity: on.get() }));
  const idleStyle = useAnimatedStyle(() => ({ opacity: 1 - on.get() }));
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.get() }] }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => press.set(withTiming(0.88, { duration: 90 }))}
      onPressOut={() => press.set(withSpring(1, SPRING))}
      accessibilityRole={log ? 'button' : 'tab'}
      accessibilityState={{ selected }}
      accessibilityLabel={item.label}
      style={{ flex: 1, height: PILL_HEIGHT, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View
        style={[{ width: ICON_METRICS.tabSize, height: ICON_METRICS.tabSize }, pressStyle]}
      >
        {log ? (
          <Image
            source={tabIconAssets.log}
            style={{ width: ICON_METRICS.tabSize, height: ICON_METRICS.tabSize }}
            resizeMode="contain"
            aria-hidden
          />
        ) : (
          <>
            <Animated.View style={[{ position: 'absolute' }, idleStyle]}>
              <Icon name={item.icon} color={idleColor} size={ICON_METRICS.tabSize} />
            </Animated.View>
            <Animated.View style={[{ position: 'absolute' }, activeStyle]}>
              <Icon name={item.icon} color={activeColor} size={ICON_METRICS.tabSize} />
            </Animated.View>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}
