/** Admin building blocks shared across screens. */
import { router } from 'expo-router';
import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { dayShort, formatTime, fromISODate } from '@urja/shared/format';
import { orderStatusLabel } from '@urja/shared/orders';
import type { Appointment, Order, Slot } from '@urja/shared/types';
import { colors, font, radius, spacing } from '@/theme';
import { Card, Icon, Row } from './ui';

export const WIDE = 900;
export const useWide = () => useWindowDimensions().width >= WIDE;

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold';

export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void, destructive = false) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Back', style: 'cancel' },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}

export function showMessage(title: string, message?: string) {
  if (Platform.OS === 'web') window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}

export function appointmentStatus(a: Appointment): { label: string; tone: Tone } {
  if (a.status === 'cancelled') return { label: 'CANCELLED', tone: 'danger' };
  if (a.status === 'no_show') return { label: 'NO-SHOW', tone: 'warning' };
  if (a.status === 'completed') return { label: 'COMPLETED', tone: 'neutral' };
  return { label: 'CONFIRMED', tone: 'success' };
}

export function orderStatus(o: Order): { label: string; tone: Tone } {
  const tone: Tone =
    o.status === 'delivered' ? 'success' : o.status === 'cancelled' || o.status === 'refunded' ? 'danger' : o.status === 'return_requested' ? 'warning' : o.status === 'placed' ? 'gold' : 'info';
  return { label: orderStatusLabel[o.status].toUpperCase(), tone };
}

export const paymentLabel: Record<string, string> = {
  upi: 'UPI',
  gpay: 'Google Pay',
  phonepe: 'PhonePe',
  paytm: 'Paytm',
  debit_card: 'Debit card',
  credit_card: 'Credit card',
  netbanking: 'Net banking',
  qr: 'QR',
  cod: 'Cash on delivery',
  cash_at_clinic: 'Cash at clinic',
  upi_at_clinic: 'UPI at clinic',
};

/** Title row for a tab page: big title, subtitle, actions on the right (wrap under on phones). */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md, justifyContent: 'space-between' }}>
      <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 200 }}>
        <Text style={font.h1}>{title}</Text>
        {subtitle ? <Text style={[font.small, { color: colors.textMuted }]}>{subtitle}</Text> : null}
      </View>
      {actions ? <Row style={{ flexWrap: 'wrap' }}>{actions}</Row> : null}
    </View>
  );
}

export function StatCard({ icon, label, value, hint, tint = colors.primaryLight, color = colors.primary, onPress }: { icon: string; label: string; value: string; hint?: string; tint?: string; color?: string; onPress?: () => void }) {
  const four = useWindowDimensions().width >= 1180;
  return (
    <Card onPress={onPress} containerStyle={{ flexGrow: 1, flexBasis: four ? '22%' : '40%' }} style={{ gap: 4 }}>
      <View style={[styles.statIcon, { backgroundColor: tint }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <Text style={font.h2}>{value}</Text>
      <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{label}</Text>
      {hint ? <Text style={[font.tiny, { color }]} numberOfLines={1}>{hint}</Text> : null}
    </Card>
  );
}

/** Tabs within a page. Scrolls sideways on phones when there are many. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segment}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: sel }} style={[styles.segBtn, sel && styles.segActive]}>
            <Text style={[font.smallStrong, { color: sel ? colors.primary : colors.textMuted }]} numberOfLines={1}>
              {o.label}
              {o.count != null ? ` (${o.count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export type Column<T> = {
  key: string;
  title: string;
  /** Relative width on desktop. */
  flex?: number;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
  /** Hide on phones (secondary detail). */
  wideOnly?: boolean;
};

const cellText = (node: React.ReactNode, strong?: boolean, align?: 'left' | 'right') =>
  typeof node === 'string' || typeof node === 'number' ? (
    <Text style={[strong ? font.bodyStrong : font.body, { textAlign: align ?? 'left' }]} numberOfLines={2}>
      {node}
    </Text>
  ) : (
    node
  );

/** A table on desktop, a stack of cards on phones. The first column is the row's title on phones. */
export function DataTable<T>({ columns, rows, rowKey, onRowPress, empty = 'Nothing here.', limit }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; onRowPress?: (r: T) => void; empty?: string; limit?: number }) {
  const wide = useWide();
  const shown = limit ? rows.slice(0, limit) : rows;
  if (!rows.length) {
    return (
      <Card>
        <Text style={[font.body, { color: colors.textMuted, textAlign: 'center' }]}>{empty}</Text>
      </Card>
    );
  }
  if (!wide) {
    const [first, ...rest] = columns.filter((c) => !c.wideOnly);
    return (
      <View style={{ gap: spacing.sm }}>
        {shown.map((r) => (
          <Card key={rowKey(r)} onPress={onRowPress ? () => onRowPress(r) : undefined} style={{ gap: 6, padding: spacing.md }}>
            {cellText(first.render(r), true)}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: 6 }}>
              {rest.map((c) => (
                <View key={c.key} style={{ gap: 2, minWidth: 90 }}>
                  <Text style={[font.tiny, { color: colors.textFaint }]}>{c.title.toUpperCase()}</Text>
                  {cellText(c.render(r))}
                </View>
              ))}
            </View>
          </Card>
        ))}
      </View>
    );
  }
  return (
    <Card padded={false} style={{ overflow: 'hidden' }}>
      <View style={[styles.tr, styles.th]}>
        {columns.map((c) => (
          <Text key={c.key} style={[font.tiny, { flex: c.flex ?? 1, color: colors.textMuted, textAlign: c.align ?? 'left' }]}>
            {c.title.toUpperCase()}
          </Text>
        ))}
      </View>
      {shown.map((r, i) => (
        <Pressable
          key={rowKey(r)}
          disabled={!onRowPress}
          onPress={onRowPress ? () => onRowPress(r) : undefined}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.tr, i > 0 && styles.trBorder, (pressed || hovered) && onRowPress ? { backgroundColor: colors.surfaceMuted } : null]}
        >
          {columns.map((c) => (
            <View key={c.key} style={{ flex: c.flex ?? 1, alignItems: c.align === 'right' ? 'flex-end' : 'flex-start' }}>
              {cellText(c.render(r), false, c.align)}
            </View>
          ))}
        </Pressable>
      ))}
    </Card>
  );
}

/** Small vertical bar chart (no chart library needed). */
export function Bars({ data, format }: { data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  // Label only the first, middle and last bars so day numbers never get squeezed.
  const labelled = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]);
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 110 }}>
        {data.map((d, i) => (
          <View key={i} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }} accessibilityLabel={`${d.label}: ${format ? format(d.value) : d.value}`}>
            <View style={{ width: '70%', height: `${Math.max(3, (d.value / max) * 100)}%`, backgroundColor: d.value ? colors.primary : colors.border, borderRadius: 4 }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {data.map((d, i) => (labelled.has(i) ? <Text key={i} style={[font.tiny, { color: colors.textFaint }]}>{d.label}</Text> : null))}
      </View>
    </View>
  );
}

/** Horizontal strip of dates. */
export function DateStrip({ dates, value, onChange }: { dates: string[]; value: string; onChange: (d: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}>
      {dates.map((iso) => {
        const d = fromISODate(iso);
        const sel = iso === value;
        return (
          <Pressable key={iso} onPress={() => onChange(iso)} style={[styles.date, sel && styles.dateSel]} accessibilityRole="button" accessibilityState={{ selected: sel }}>
            <Text style={[font.tiny, { color: sel ? 'rgba(255,255,255,0.85)' : colors.textMuted }]}>{dayShort(d.getDay()).toUpperCase()}</Text>
            <Text style={[font.h3, { color: sel ? '#fff' : colors.text }]}>{d.getDate()}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SlotGrid({ slots, value, onChange }: { slots: Slot[]; value?: string; onChange: (t: string) => void }) {
  if (!slots.length) return <Text style={[font.small, { color: colors.textMuted }]}>No slots on this day.</Text>;
  return (
    <View style={styles.slots}>
      {slots.map((s) => {
        const sel = s.time === value;
        return (
          <Pressable
            key={s.time}
            disabled={!s.available}
            onPress={() => onChange(s.time)}
            style={[styles.slot, sel && styles.slotSel, !s.available && styles.slotOff]}
            accessibilityRole="button"
            accessibilityState={{ selected: sel, disabled: !s.available }}
          >
            <Text style={[font.smallStrong, { color: sel ? '#fff' : s.available ? colors.text : colors.textFaint, textDecorationLine: s.available ? 'none' : 'line-through' }]}>{formatTime(s.time)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Two columns on wide screens, stacked on phones. */
export function Columns({ children, gap = spacing.lg, ratio }: { children: React.ReactNode; gap?: number; ratio?: number[] }) {
  const wide = useWide();
  const items = React.Children.toArray(children);
  if (!wide) return <View style={{ gap }}>{items}</View>;
  return (
    <View style={{ flexDirection: 'row', gap, alignItems: 'flex-start' }}>
      {items.map((c, i) => (
        <View key={i} style={{ flex: ratio?.[i] ?? 1, gap, minWidth: 0 }}>
          {c}
        </View>
      ))}
    </View>
  );
}

/** Back if there is history, otherwise the section's list (deep links, refresh). */
export function goBack(fallback: string) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

const styles = StyleSheet.create({
  statIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 3, flexGrow: 1 },
  segBtn: { flexGrow: 1, alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.sm },
  segActive: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  tr: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  th: { backgroundColor: colors.surfaceMuted, paddingVertical: spacing.sm },
  trBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  date: { width: 58, paddingVertical: spacing.sm, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 1 },
  dateSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, minWidth: 86, alignItems: 'center' },
  slotSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotOff: { backgroundColor: colors.surfaceMuted },
});
