/**
 * URJA UI kit: the small set of primitives every screen is composed from.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, ff, font, gradients, radius, shadow, spacing } from '@/theme';

export type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 20, color = colors.text }: { name: string; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name as IconName} size={size} color={color} />;
}

// ---------- layout ----------
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
  footer,
  ...rest
}: { children: React.ReactNode; scroll?: boolean; edges?: Edge[]; contentStyle?: StyleProp<ViewStyle>; footer?: React.ReactNode } & ScrollViewProps) {
  return (
    <SafeAreaView edges={edges} style={styles.screen}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.screenContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          {...rest}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, width: '100%', maxWidth: 1080, alignSelf: 'center' }, contentStyle]}>{children}</View>
      )}
      {footer ? <SafeAreaView edges={['bottom']} style={styles.footer}>{footer}</SafeAreaView> : null}
    </SafeAreaView>
  );
}

export function Header({ title, subtitle, right, back = true }: { title: string; subtitle?: string; right?: React.ReactNode; back?: boolean }) {
  return (
    <View style={styles.header}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.iconBtn}
          hitSlop={8}
        >
          <Icon name="chevron-left" size={30} />
        </Pressable>
      ) : (
        <View style={{ width: 40 }} />
      )}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={[font.h3, { fontSize: 19 }]} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function Row({ children, style, gap = spacing.sm }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={font.h3}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[font.smallStrong, { color: colors.primary }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------- surfaces ----------
export function Card({
  children,
  style,
  containerStyle,
  onPress,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Outer layout (width, margins) — applied to the pressable wrapper when the card is tappable. */
  containerStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
}) {
  const content = <View style={[styles.card, padded && { padding: spacing.lg }, !onPress && containerStyle, style, onPress && { flex: 1 }]}>{children}</View>;
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [containerStyle, pressed && { opacity: 0.85, transform: [{ scale: 0.995 }] }]}>
      {content}
    </Pressable>
  );
}

export function ListItem({
  icon,
  title,
  subtitle,
  onPress,
  right,
  danger,
}: { icon?: string; title: string; subtitle?: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.listItem, pressed && { backgroundColor: colors.surfaceMuted }]}>
      {icon ? (
        <View style={[styles.listIcon, danger && { backgroundColor: colors.dangerLight }]}>
          <Icon name={icon} size={20} color={danger ? colors.danger : colors.primary} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={[font.bodyStrong, danger && { color: colors.danger }]}>{title}</Text>
        {subtitle ? <Text style={[font.small, { color: colors.textMuted }]}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron-right" size={20} color={colors.textFaint} /> : null)}
    </Pressable>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, style]} />;
}

// ---------- controls ----------
type ButtonVariant = 'primary' | 'orange' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold' | 'onDark';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  size = 'md',
  ...rest
}: {
  title: string;
  variant?: ButtonVariant;
  icon?: string;
  loading?: boolean;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
} & Omit<PressableProps, 'style'>) {
  const v = buttonVariants[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        { backgroundColor: v.bg, borderColor: v.border },
        pressed && { opacity: 0.85 },
        isDisabled && { opacity: 0.5 },
        style,
      ]}
      {...rest}
    >
      {v.gradient ? <LinearGradient colors={v.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 19} color={v.fg} /> : null}
          <Text numberOfLines={1} style={[size === 'sm' ? font.smallStrong : font.bodyStrong, { color: v.fg, flexShrink: 1 }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const buttonVariants: Record<ButtonVariant, { bg: string; fg: string; border: string; gradient?: readonly [string, string] }> = {
  primary: { bg: colors.primary, fg: colors.onPrimary, border: 'transparent', gradient: gradients.hero },
  orange: { bg: colors.accent, fg: colors.text, border: 'transparent', gradient: gradients.gold },
  secondary: { bg: colors.primaryLight, fg: colors.primary, border: colors.primaryLight },
  outline: { bg: 'transparent', fg: colors.primary, border: colors.primary },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  danger: { bg: colors.dangerLight, fg: colors.danger, border: colors.dangerLight },
  gold: { bg: colors.accent, fg: colors.text, border: colors.accent },
  onDark: { bg: 'transparent', fg: '#fff', border: 'rgba(255,255,255,0.5)' },
};

export function Chip({ label, selected, onPress, icon, style }: { label: string; selected?: boolean; onPress?: () => void; icon?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[styles.chip, selected && styles.chipSelected, style]}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? '#fff' : colors.text} /> : null}
      <Text style={[font.smallStrong, { color: selected ? '#fff' : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'success', style }: { label: string; tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold'; style?: StyleProp<ViewStyle> }) {
  const map = {
    success: [colors.successLight, colors.success],
    warning: [colors.warningLight, colors.warning],
    danger: [colors.dangerLight, colors.danger],
    info: [colors.infoLight, colors.info],
    neutral: [colors.surfaceMuted, colors.textMuted],
    gold: [colors.accentLight, colors.warning],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[font.tiny, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Input({
  label,
  error,
  icon,
  style,
  inputStyle,
  ...rest
}: { label?: string; error?: string; icon?: string; style?: StyleProp<ViewStyle>; inputStyle?: StyleProp<TextStyle> } & TextInputProps) {
  return (
    <View style={[{ gap: spacing.xs }, style]}>
      {label ? <Text style={[font.smallStrong, { color: colors.textMuted }]}>{label}</Text> : null}
      <View style={[styles.input, !!error && { borderColor: colors.danger }]}>
        {icon ? <Icon name={icon} size={19} color={colors.textFaint} /> : null}
        <TextInput placeholderTextColor={colors.textFaint} style={[styles.inputText, inputStyle]} {...rest} />
      </View>
      {error ? <Text style={[font.small, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

export function Stepper({ value, onChange, min = 0, max = 10 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityLabel="Decrease quantity" onPress={() => onChange(Math.max(min, value - 1))} style={styles.stepBtn} hitSlop={6}>
        <Icon name={value <= 1 && min === 0 ? 'trash-can-outline' : 'minus'} size={16} color={colors.primary} />
      </Pressable>
      <Text style={[font.bodyStrong, { minWidth: 22, textAlign: 'center' }]}>{value}</Text>
      <Pressable accessibilityLabel="Increase quantity" onPress={() => onChange(Math.min(max, value + 1))} style={styles.stepBtn} hitSlop={6} disabled={value >= max}>
        <Icon name="plus" size={16} color={value >= max ? colors.textFaint : colors.primary} />
      </Pressable>
    </View>
  );
}

// ---------- display ----------
export function Avatar({
  label,
  size = 56,
  tint = colors.primaryLight,
  color = colors.primary,
  source,
}: {
  label: string;
  size?: number;
  tint?: string;
  color?: string;
  source?: ImageSourcePropType;
}) {
  if (source) {
    return <Image source={source} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tint }} resizeMode="cover" />;
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2.6, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color, fontWeight: '700', fontFamily: ff('700'), fontSize: size * 0.36 }}>{label}</Text>
    </View>
  );
}

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <Row gap={3}>
      <Icon name="star" size={14} color={colors.accent} />
      <Text style={font.smallStrong}>{value.toFixed(1)}</Text>
      {count != null ? <Text style={[font.small, { color: colors.textMuted }]}>({count})</Text> : null}
    </Row>
  );
}

export function EmptyState({ icon, title, body, action, onAction }: { icon: string; title: string; body?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={34} color={colors.primary} />
      </View>
      <Text style={[font.h3, { textAlign: 'center' }]}>{title}</Text>
      {body ? <Text style={[font.body, { color: colors.textMuted, textAlign: 'center' }]}>{body}</Text> : null}
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: spacing.sm, alignSelf: 'stretch' }} /> : null}
    </View>
  );
}

export function KeyValue({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Text style={[strong ? font.bodyStrong : font.body, { color: strong ? colors.text : colors.textMuted }]}>{k}</Text>
      <Text style={[strong ? font.h3 : font.bodyStrong, { flexShrink: 1, textAlign: 'right' }]}>{v}</Text>
    </Row>
  );
}

export function Notice({ icon = 'information-outline', text, tone = 'info' }: { icon?: string; text: string; tone?: 'info' | 'warning' | 'success' | 'danger' }) {
  const map = { info: [colors.infoLight, colors.info], warning: [colors.warningLight, colors.warning], success: [colors.successLight, colors.success], danger: [colors.dangerLight, colors.danger] } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.notice, { backgroundColor: bg }]}>
      <Icon name={icon} size={18} color={fg} />
      <Text style={[font.small, { color: fg, flex: 1 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2, gap: spacing.lg, width: '100%', maxWidth: 1080, alignSelf: 'center' },
  footer: { width: '100%', maxWidth: 1080, alignSelf: 'center', backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: -spacing.xs },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: '#EEEFED', ...shadow.card },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  listIcon: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 52, borderRadius: radius.pill, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderWidth: 1.5, overflow: 'hidden' },
  buttonSm: { minHeight: 40, paddingHorizontal: spacing.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm + 2, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  badge: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.pill },
  input: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 50 },
  inputText: { flex: 1, fontSize: 16, fontFamily: ff('500'), color: colors.text, paddingVertical: spacing.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.xs, paddingVertical: 2, backgroundColor: colors.surface },
  stepBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  emptyIcon: { width: 76, height: 76, borderRadius: 30, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, alignItems: 'flex-start' },
});
