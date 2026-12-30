import { onPrivacyLock } from '@/services/privacy-events';
import { RADIUS } from './radius';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  type ViewStyle,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { Icon } from './icon';
import { useTheme } from './theme';
import { usePageHeading, type PageHeadingAction } from './page-heading';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
export { useTheme } from './theme';
export function T({
  children,
  size = 14,
  color,
  weight = '400',
  style,
  lines,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  weight?: TextStyle['fontWeight'];
  style?: StyleProp<TextStyle>;
  lines?: number;
}) {
  const { C } = useTheme();
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontSize: size,
          flexShrink: 1,
          color: color || C.ink,
          fontWeight: weight,
          letterSpacing: -0.2,
          lineHeight: size * 1.4,
          fontFamily:
            Platform.OS === 'web'
              ? 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
              : undefined,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Button({
  children,
  onPress,
  icon,
  variant = 'primary',
  small,
  disabled,
  style,
  label,
}: {
  children?: React.ReactNode;
  onPress: () => void;
  icon?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'dark' | 'white';
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  label?: string;
}) {
  const { C } = useTheme();
  const color =
    variant === 'primary' || variant === 'dark' ? C.white : variant === 'white' ? '#151518' : C.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label || (typeof children === 'string' ? children : undefined)}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          minHeight: small ? 42 : 48,
          flexShrink: 1,
          paddingHorizontal: small ? 12 : 18,
          paddingVertical: 8,
          borderRadius: RADIUS.control,
          backgroundColor:
            variant === 'primary'
              ? '#D92D3A'
              : variant === 'dark'
                ? C.black
                : variant === 'ghost'
                  ? 'transparent'
                  : variant === 'white'
                    ? C.white
                    : C.surface,
          borderColor: variant === 'secondary' ? C.line : 'transparent',
          borderWidth: 1,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {!!icon && <Icon name={icon} size={small ? 15 : 17} color={color} />}
      <T size={small ? 13 : 14} color={color} weight="600">
        {children}
      </T>
    </Pressable>
  );
}
export function IconButton({
  name,
  onPress,
  label,
  color,
  style,
  disabled = false,
}: {
  name: string;
  onPress: () => void;
  label: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const { C } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: 44,
          height: 44,
          borderRadius: RADIUS.control,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? C.line : 'transparent',
          opacity: disabled ? 0.35 : 1,
        },
        style,
      ]}
    >
      <Icon name={name} color={color || C.muted} size={20} />
    </Pressable>
  );
}
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { S } = useTheme();
  return <View style={[S.card, style]}>{children}</View>;
}
export function Badge({
  children,
  red,
  dark,
}: {
  children: React.ReactNode;
  red?: boolean;
  dark?: boolean;
}) {
  const { C } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: red ? C.redSoft : dark ? '#303034' : C.bg,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: RADIUS.small,
      }}
    >
      <T size={10} weight="600" color={red ? C.red : dark ? '#DEDEE1' : C.muted}>
        {children}
      </T>
    </View>
  );
}
export function Label({ children }: { children: React.ReactNode }) {
  const { C } = useTheme();
  return (
    <T
      size={10}
      color={C.muted}
      weight="600"
      style={{ letterSpacing: 1.4, textTransform: 'uppercase' }}
    >
      {children}
    </T>
  );
}
export function Field({
  label,
  ...props
}: React.ComponentPropsWithRef<typeof TextInput> & { label?: string }) {
  const { C } = useTheme();
  return (
    <View style={{ gap: 7, flexShrink: 1 }}>
      {!!label && (
        <T size={12} weight="600">
          {label}
        </T>
      )}
      <TextInput
        placeholderTextColor={C.subtle}
        selectionColor={C.red}
        {...props}
        accessibilityLabel={props.accessibilityLabel || label || props.placeholder}
        style={[
          {
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: RADIUS.control,
            backgroundColor: C.bg,
            paddingHorizontal: 14,
            paddingVertical: 12,
            minHeight: 46,
            color: C.ink,
            fontSize: 14,
            textAlignVertical: props.multiline ? 'top' : 'center',
          },
          props.style,
        ]}
      />
    </View>
  );
}
export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: string;
}) {
  const { C } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label || icon?.replace(/-/g, ' ')}
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 7,
        alignItems: 'center',
        backgroundColor: selected ? C.ink : C.surface,
        borderWidth: 1,
        borderColor: selected ? C.ink : C.line,
        paddingHorizontal: 14,
        minHeight: 44,
        paddingVertical: 8,
        borderRadius: RADIUS.icon,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {!!icon && <Icon name={icon} size={15} color={selected ? C.surface : C.muted} />}
      <T size={12} color={selected ? C.surface : C.muted} weight={selected ? '600' : '500'}>
        {label}
      </T>
    </Pressable>
  );
}
export function Progress({
  value,
  color,
  height = 5,
}: {
  value: number;
  color?: string;
  height?: number;
}) {
  const { C } = useTheme();
  return (
    <View style={{ height, borderRadius: 0, backgroundColor: C.line, overflow: 'hidden' }}>
      <View
        style={{
          width: `${Math.min(100, Math.max(0, value * 100))}%`,
          height,
          borderRadius: 0,
          backgroundColor: color || C.red,
        }}
      />
    </View>
  );
}
export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const { C, S } = useTheme();
  return (
    <View style={[S.between, { marginBottom: 12, flexWrap: 'wrap' }]}>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180, minWidth: 0 }}>
        <T size={16} weight="700">
          {title}
        </T>
        {!!subtitle && (
          <T size={12} color={C.muted} style={{ marginTop: 3 }}>
            {subtitle}
          </T>
        )}
      </View>
      {action}
    </View>
  );
}
export function PageTitle({
  title,
  subtitle,
  action,
  headerAction,
  headerSecondaryAction,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  headerAction?: PageHeadingAction;
  headerSecondaryAction?: PageHeadingAction;
}) {
  const { C } = useTheme();
  const { width } = useWindowDimensions();
  const compactHeading = usePageHeading(title, subtitle, headerAction, headerSecondaryAction);
  if (compactHeading)
    return action ? (
      <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>{action}</View>
    ) : null;
  return (
    <View style={{ gap: 14, marginBottom: 0 }}>
      <View style={{ gap: 5 }}>
        <T
          size={width < 600 ? 30 : 34}
          weight="700"
          style={{ letterSpacing: -1, lineHeight: width < 600 ? 37 : 42 }}
        >
          {title}
        </T>
        {!!subtitle && (
          <T color={C.muted} size={14}>
            {subtitle}
          </T>
        )}
      </View>
      {action && <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>{action}</View>}
    </View>
  );
}

export function Empty({
  icon = 'layers',
  title,
  description,
  action,
}: {
  icon?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  const { C } = useTheme();
  return (
    <View style={{ paddingVertical: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: RADIUS.icon,
            backgroundColor: C.redSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={icon} color={C.red} size={16} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <T size={15} weight="600">
            {title}
          </T>
          <T color={C.muted} size={13} style={{ maxWidth: 400 }}>
            {description}
          </T>
        </View>
      </View>
      {action}
    </View>
  );
}

export function Sheet({
  visible,
  onClose,
  onDismiss,
  title,
  subtitle,
  children,
  wide,
  contentKey,
  scrollable = true,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  onDismiss?: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
  // Reset body scrolling when a sheet switches between editor and picker pages.
  contentKey?: string;
  scrollable?: boolean;
  footer?: React.ReactNode;
}) {
  useEffect(() => (visible ? onPrivacyLock(onClose) : undefined), [visible, onClose]);
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    // Close web sheets when navigating to the full search page.
    window.addEventListener('docit:command-selected', onClose);
    return () => window.removeEventListener('docit:command-selected', onClose);
  }, [visible, onClose]);
  const { C, S } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: width < 600 ? 'flex-end' : 'center',
          alignItems: 'center',
          backgroundColor: '#10101488',
          padding: width < 600 ? 0 : 24,
        }}
      >
        <Pressable
          accessibilityLabel="Close dialog"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: wide ? 720 : 500,
            maxHeight: '92%',
            height: scrollable ? undefined : '90%',
            backgroundColor: C.surface,
            borderTopLeftRadius: RADIUS.sheet,
            borderTopRightRadius: RADIUS.sheet,
            borderBottomLeftRadius: width < 600 ? 0 : RADIUS.sheet,
            borderBottomRightRadius: width < 600 ? 0 : RADIUS.sheet,
            overflow: 'hidden',
          }}
        >
          <View
            style={[
              S.between,
              { padding: 20, paddingBottom: 16, borderBottomWidth: 1, borderColor: C.line },
            ]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <T size={22} weight="700">
                {title}
              </T>
              {!!subtitle && (
                <T size={12} color={C.muted} style={{ marginTop: 4 }}>
                  {subtitle}
                </T>
              )}
            </View>
            <IconButton name="close" onPress={onClose} label="Close dialog" />
          </View>
          {scrollable ? (
            <ScrollView
              key={contentKey}
              style={{ flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: 20,
                gap: 18,
                paddingBottom: footer ? 20 : Math.max(insets.bottom, 16) + 20,
              }}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={{ flex: 1, minHeight: 0 }}>{children}</View>
          )}
          {!!footer && (
            <View
              style={{
                flexShrink: 0,
                padding: 20,
                paddingTop: 14,
                paddingBottom: Math.max(insets.bottom, 16),
                borderTopWidth: 1,
                borderColor: C.line,
                backgroundColor: C.surface,
              }}
            >
              {footer}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function ConfirmButton({
  onConfirm,
  children,
}: {
  onConfirm: () => void;
  children: string;
}) {
  const { C, S } = useTheme();
  const [confirm, setConfirm] = useState(false);
  return (
    <View style={{ gap: 10 }}>
      <Button variant="secondary" icon="trash" onPress={() => setConfirm(true)}>
        {children}
      </Button>
      {confirm && (
        <View
          style={{ padding: 16, borderRadius: RADIUS.control, backgroundColor: C.redSoft, gap: 12 }}
        >
          <T size={12}>
            This removes the selected local data. Export a backup first if you need it.
          </T>
          <View style={S.row}>
            <Button
              small
              onPress={() => {
                onConfirm();
                setConfirm(false);
              }}
            >
              Yes, continue
            </Button>
            <Button small variant="ghost" onPress={() => setConfirm(false)}>
              Cancel
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}
