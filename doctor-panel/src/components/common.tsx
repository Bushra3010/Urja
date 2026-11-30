/** Doctor-panel building blocks shared across screens. */
import { router } from 'expo-router';
import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { clinics } from '@urja/shared/catalog';
import { dayShort, formatTime, fromISODate, initials, rupees } from '@urja/shared/format';
import type { Appointment, Slot } from '@urja/shared/types';
import { useT } from '@/i18n';
import { colors, font, radius, spacing } from '@/theme';
import { Avatar, Badge, Card, Icon, Row } from './ui';

export const WIDE = 900;
export const useWide = () => useWindowDimensions().width >= WIDE;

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

export const clinicName = (id?: string) => clinics.find((c) => c.id === id)?.name.replace(/^URJA\s+/, '') ?? '';

export function statusInfo(a: Appointment): { label: string; tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold' } {
  if (a.status === 'cancelled') return { label: 'CANCELLED', tone: 'danger' };
  if (a.status === 'no_show') return { label: 'NO-SHOW', tone: 'warning' };
  if (a.status === 'completed') return { label: 'COMPLETED', tone: 'neutral' };
  if (a.checkedInAt) return { label: 'WAITING', tone: 'gold' };
  return { label: 'CONFIRMED', tone: 'success' };
}

export function ModeBadge({ a }: { a: Appointment }) {
  const t = useT();
  return a.mode === 'online' ? <Badge label={t('online').toUpperCase()} tone="info" /> : <Badge label={t('inClinic').toUpperCase()} tone="gold" />;
}

/** One appointment in a list: time, patient, mode, status. */
export function AppointmentRow({ a, showDate }: { a: Appointment; showDate?: boolean }) {
  const st = statusInfo(a);
  const d = fromISODate(a.date);
  return (
    <Card onPress={() => router.push(`/appointment/${a.id}`)} padded={false}>
      <Row gap={spacing.md} style={{ padding: spacing.md }}>
        <View style={styles.time}>
          {showDate ? <Text style={[font.tiny, { color: colors.textMuted }]}>{dayShort(d.getDay())} {d.getDate()}</Text> : null}
          <Text style={[font.bodyStrong, { color: colors.primary }]}>{formatTime(a.time).replace(' ', '\n')}</Text>
        </View>
        <Avatar label={initials(a.patient.name)} size={42} tint={a.mode === 'online' ? colors.infoLight : colors.accentLight} color={a.mode === 'online' ? colors.info : colors.offline} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={font.bodyStrong} numberOfLines={1}>{a.patient.name}</Text>
          <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>
            {a.patient.age} yrs · {a.mode === 'online' ? 'Online consult' : clinicName(a.clinicId)}
          </Text>
          {a.concern ? <Text style={[font.small, { color: colors.textFaint }]} numberOfLines={1}>{a.concern}</Text> : null}
          <Row gap={6} style={{ marginTop: 2, flexWrap: 'wrap' }}>
            <Badge label={st.label} tone={st.tone} />
            <ModeBadge a={a} />
          </Row>
        </View>
      </Row>
    </Card>
  );
}

export function StatCard({ icon, label, value, tint = colors.primaryLight, color = colors.primary, onPress }: { icon: string; label: string; value: string; tint?: string; color?: string; onPress?: () => void }) {
  const four = useWindowDimensions().width >= 1180;
  return (
    <Card onPress={onPress} containerStyle={[styles.stat, { flexBasis: four ? '22%' : '40%' }]} style={[styles.statInner]}>
      <View style={[styles.statIcon, { backgroundColor: tint }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <Text style={font.h2}>{value}</Text>
      <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{label}</Text>
    </Card>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.segment}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          onPress={() => onChange(o.value)}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          style={[styles.segBtn, o.value === value && styles.segActive]}
        >
          <Text style={[font.smallStrong, { color: o.value === value ? colors.primary : colors.textMuted }]} numberOfLines={1}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Horizontal strip of dates with an optional per-date count. */
export function DateStrip({ dates, value, onChange, counts }: { dates: string[]; value: string; onChange: (d: string) => void; counts?: Record<string, number> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}>
      {dates.map((iso) => {
        const d = fromISODate(iso);
        const sel = iso === value;
        const c = counts?.[iso];
        return (
          <Pressable key={iso} onPress={() => onChange(iso)} style={[styles.date, sel && styles.dateSel]} accessibilityRole="button" accessibilityState={{ selected: sel }}>
            <Text style={[font.tiny, { color: sel ? 'rgba(255,255,255,0.85)' : colors.textMuted }]}>{dayShort(d.getDay()).toUpperCase()}</Text>
            <Text style={[font.h3, { color: sel ? '#fff' : colors.text }]}>{d.getDate()}</Text>
            {counts ? <Text style={[font.tiny, { color: sel ? '#fff' : c ? colors.primary : colors.textFaint }]}>{c ? `${c} appt` : '—'}</Text> : null}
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
            <Text style={[font.smallStrong, { color: sel ? '#fff' : s.available ? colors.text : colors.textFaint, textDecorationLine: s.available ? 'none' : 'line-through' }]}>
              {formatTime(s.time)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Money({ n, style }: { n: number; style?: object }) {
  return <Text style={[font.bodyStrong, style]}>{rupees(n)}</Text>;
}

/** Two columns on wide screens, stacked on phones. */
export function Columns({ children, gap = spacing.lg }: { children: React.ReactNode; gap?: number }) {
  const wide = useWide();
  const items = React.Children.toArray(children);
  if (!wide) return <View style={{ gap }}>{items}</View>;
  return (
    <View style={{ flexDirection: 'row', gap, alignItems: 'flex-start' }}>
      {items.map((c, i) => (
        <View key={i} style={{ flex: 1, gap }}>
          {c}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  time: { width: 58, alignItems: 'center' },
  stat: { flexGrow: 1 },
  statInner: { gap: 4 },
  statIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 3 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.sm },
  segActive: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  date: { width: 62, paddingVertical: spacing.sm, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 1 },
  dateSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, minWidth: 86, alignItems: 'center' },
  slotSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotOff: { backgroundColor: colors.surfaceMuted },
});

/** Back if there is history (normal in-app use), otherwise a sensible parent (deep links, refresh). */
export function goBack(fallback: '/' | '/availability' | '/more' | '/appointments') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
