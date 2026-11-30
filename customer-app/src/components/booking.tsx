import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useT } from '@/i18n';
import { paymentLabel, paymentMethods, simulatedGateway } from '@/services/payments';
import { availableDates, generateSlots } from '@/services/scheduling';
import { colors, font, radius, spacing } from '@/theme';
import type { Appointment, ConsultMode, Doctor, PaymentMethodId, Slot } from '@/types';
import { dayShort, formatTime, fromISODate, rupees } from '@/utils/format';
import { Button, Icon, Notice, Row } from './ui';

// ---------------------------------------------------------------- date + slot picker
export function DateStrip({ dates, value, onChange }: { dates: string[]; value?: string; onChange: (d: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
      {dates.map((iso) => {
        const d = fromISODate(iso);
        const selected = iso === value;
        return (
          <Pressable key={iso} onPress={() => onChange(iso)} style={[styles.date, selected && styles.dateSelected]} accessibilityState={{ selected }}>
            <Text style={[font.tiny, { color: selected ? 'rgba(255,255,255,0.85)' : colors.textMuted }]}>{dayShort(d.getDay()).toUpperCase()}</Text>
            <Text style={[font.h2, { color: selected ? '#fff' : colors.text }]}>{d.getDate()}</Text>
            <Text style={[font.tiny, { color: selected ? 'rgba(255,255,255,0.85)' : colors.textMuted }]}>
              {d.toLocaleString('en-IN', { month: 'short' }).toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const sessionMeta: Record<Slot['session'], { label: 'morning' | 'evening' | 'online'; icon: string }> = {
  morning: { label: 'morning', icon: 'weather-sunset-up' },
  evening: { label: 'evening', icon: 'weather-night' },
  online: { label: 'online', icon: 'video-outline' },
};

export function SlotGrid({ slots, value, onChange }: { slots: Slot[]; value?: string; onChange: (t: string) => void }) {
  const t = useT();
  const groups = (['morning', 'evening', 'online'] as const).map((s) => ({ session: s, slots: slots.filter((x) => x.session === s) })).filter((g) => g.slots.length);
  if (!slots.length || slots.every((s) => !s.available)) {
    return <Notice icon="calendar-remove-outline" tone="warning" text={t('noSlots')} />;
  }
  return (
    <View style={{ gap: spacing.md }}>
      {groups.map((g) => (
        <View key={g.session} style={{ gap: spacing.sm }}>
          <Row gap={6}>
            <Icon name={sessionMeta[g.session].icon} size={16} color={colors.textMuted} />
            <Text style={[font.smallStrong, { color: colors.textMuted }]}>
              {t(sessionMeta[g.session].label)} · {g.slots.filter((s) => s.available).length} available
            </Text>
          </Row>
          <View style={styles.slotGrid}>
            {g.slots.map((s) => {
              const selected = s.time === value;
              return (
                <Pressable
                  key={s.time}
                  disabled={!s.available}
                  onPress={() => onChange(s.time)}
                  style={[styles.slot, selected && styles.slotSelected, !s.available && styles.slotDisabled]}
                  accessibilityState={{ selected, disabled: !s.available }}
                  accessibilityLabel={`${formatTime(s.time)}${s.available ? '' : ', booked'}`}
                >
                  <Text style={[font.smallStrong, { color: selected ? '#fff' : s.available ? colors.text : colors.textFaint, textDecorationLine: s.available ? 'none' : 'line-through' }]}>
                    {formatTime(s.time)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Dates + slots for one doctor/mode/clinic, recomputed live from current bookings. */
export function useSlotPicker(params: { doctor?: Doctor; mode?: ConsultMode; clinicId?: string; appointments: Appointment[]; ignoreAppointmentId?: string }) {
  const { doctor, mode, clinicId, appointments, ignoreAppointmentId } = params;
  const dates = useMemo(
    () => (doctor && mode && (mode === 'online' || clinicId) ? availableDates(doctor, mode, clinicId) : []),
    [doctor, mode, clinicId],
  );
  const slotsFor = (date?: string) =>
    doctor && mode && date ? generateSlots({ doctor, mode, clinicId, date, appointments, ignoreAppointmentId }) : [];
  /** First date that still has a free slot (today's may all be in the past). */
  const firstOpenDate = dates.find((d) => slotsFor(d).some((s) => s.available)) ?? dates[0];
  return { dates, slotsFor, firstOpenDate };
}

// ---------------------------------------------------------------- payment
export function PaymentMethodList({ scope, value, onChange }: { scope: 'order' | 'appointment'; value?: PaymentMethodId; onChange: (m: PaymentMethodId) => void }) {
  const groups = [
    { key: 'upi', title: 'UPI' },
    { key: 'card', title: 'Cards' },
    { key: 'other', title: 'Net banking' },
    { key: 'offline', title: scope === 'order' ? 'Pay on delivery' : 'Pay at clinic' },
  ] as const;
  return (
    <View style={{ gap: spacing.md }}>
      {groups.map((g) => {
        const methods = paymentMethods.filter((m) => m.group === g.key && m.scope.includes(scope));
        if (!methods.length) return null;
        return (
          <View key={g.key} style={{ gap: spacing.xs }}>
            <Text style={[font.tiny, { color: colors.textMuted }]}>{g.title.toUpperCase()}</Text>
            <View style={styles.methodBox}>
              {methods.map((m, i) => {
                const selected = value === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => onChange(m.id)}
                    style={[styles.method, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                  >
                    <Icon name={m.icon} size={20} color={colors.primary} />
                    <Text style={[font.body, { flex: 1 }]}>{m.label}</Text>
                    <Icon name={selected ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={selected ? colors.primary : colors.textFaint} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

type SheetState = 'idle' | 'processing' | 'failed';

/**
 * Simulated payment gateway sheet. Handles processing, failure and retry.
 * Swap the body of `simulatedGateway` for the real provider SDK in Phase 2.
 */
export function PaymentSheet({
  visible,
  amount,
  method,
  onClose,
  onSuccess,
  onFailure,
}: {
  visible: boolean;
  amount: number;
  method: PaymentMethodId;
  onClose: () => void;
  onSuccess: (txnId: string) => void;
  onFailure?: () => void;
}) {
  const [state, setState] = useState<SheetState>('idle');
  const [error, setError] = useState<string>();

  const pay = async (forceFail = false) => {
    setState('processing');
    setError(undefined);
    const res = await simulatedGateway(amount, method, forceFail);
    if (res.status === 'success') {
      setState('idle');
      onSuccess(res.txnId);
    } else {
      setState('failed');
      setError(res.error);
      onFailure?.();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={6}>
              <Icon name="shield-lock" size={20} color={colors.success} />
              <Text style={font.h3}>Secure payment</Text>
            </Row>
            <Pressable onPress={onClose} disabled={state === 'processing'} hitSlop={10} accessibilityLabel="Close">
              <Icon name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </Row>
          <View style={styles.amountBox}>
            <Text style={[font.small, { color: colors.textMuted }]}>Amount payable</Text>
            <Text style={{ fontSize: 32, fontWeight: '800', color: colors.text }}>{rupees(amount)}</Text>
            <Text style={[font.smallStrong, { color: colors.primary }]}>via {paymentLabel(method)}</Text>
          </View>

          {method === 'qr' ? (
            <View style={styles.qr}>
              <Icon name="qrcode" size={120} color={colors.text} />
              <Text style={[font.small, { color: colors.textMuted }]}>Scan with any UPI app</Text>
            </View>
          ) : null}

          {state === 'processing' ? (
            <Row style={{ justifyContent: 'center', paddingVertical: spacing.md }}>
              <ActivityIndicator color={colors.primary} />
              <Text style={font.body}>Processing payment… do not close the app</Text>
            </Row>
          ) : null}

          {state === 'failed' && error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}

          <Button
            title={state === 'failed' ? `Retry payment · ${rupees(amount)}` : `Pay ${rupees(amount)}`}
            icon={state === 'failed' ? 'refresh' : 'lock-outline'}
            onPress={() => pay(false)}
            loading={state === 'processing'}
          />
          {__DEV__ && state !== 'processing' ? (
            <Pressable onPress={() => pay(true)} style={{ alignSelf: 'center' }}>
              <Text style={[font.small, { color: colors.textFaint }]}>[Dev] Simulate a failed payment</Text>
            </Pressable>
          ) : null}
          <Text style={[font.tiny, { color: colors.textFaint, textAlign: 'center' }]}>256-bit encrypted · PCI-DSS compliant gateway</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  date: { width: 62, paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', gap: 2 },
  dateSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { width: '31.5%', paddingVertical: spacing.sm + 2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center' },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotDisabled: { backgroundColor: colors.surfaceMuted, borderColor: colors.surfaceMuted },
  methodBox: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  method: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, paddingBottom: spacing.xxxl, gap: spacing.lg },
  amountBox: { alignItems: 'center', gap: 2, paddingVertical: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  qr: { alignItems: 'center', gap: spacing.xs, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.lg },
});
