import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { AppointmentRow, clinicName, Columns, confirmAction } from '@/components/common';
import { Badge, Button, Card, Chip, Icon, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { clinics } from '@urja/shared/catalog';
import { dayShort, formatDate, formatTime, toISODate } from '@urja/shared/format';
import { generateSlots, strandedAppointments } from '@urja/shared/scheduling';
import type { Doctor } from '@urja/shared/types';

const SLOT_LENGTHS = [10, 15, 20, 30];

const Days = ({ days }: { days: number[] }) => (
  <Row gap={4} style={{ flexWrap: 'wrap' }}>
    {[1, 2, 3, 4, 5, 6, 0].map((d) => (
      <View key={d} style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: days.includes(d) ? colors.primary : colors.surfaceMuted }}>
        <Text style={[font.tiny, { color: days.includes(d) ? '#fff' : colors.textFaint }]}>{dayShort(d)}</Text>
      </View>
    ))}
  </Row>
);

export default function Availability() {
  const t = useT();
  const me = useMe();
  const { appointments, updateDoctor, previewDoctorChange, removeLeave } = useDoctor();
  const [now] = useState(() => new Date());
  const today = toISODate(now);
  const stranded = strandedAppointments(me, appointments, now);
  const leaves = [...(me.leaves ?? [])].filter((l) => l.to >= today).sort((a, b) => a.from.localeCompare(b.from));

  const setSlotLength = (n: number) => {
    if (n === me.slotMinutes) return;
    const next: Doctor = { ...me, slotMinutes: n };
    const extra = previewDoctorChange(next).length - stranded.length;
    const apply = () => updateDoctor(next);
    if (extra > 0) confirmAction('Some bookings won’t line up', `${extra} existing booking(s) won’t match the new ${n}-minute slots. They stay booked; review them below.`, 'Change anyway', apply);
    else apply();
  };

  // Open slots in the next 7 days, as patients see them.
  const week = Array.from({ length: 7 }, (_, i) => toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)));
  const openFor = (date: string) => {
    let open = 0;
    let total = 0;
    const opts = [...(me.onlineAvailable ? [{ mode: 'online' as const }] : []), ...me.schedules.map((s) => ({ mode: 'offline' as const, clinicId: s.clinicId }))];
    for (const o of opts) {
      const s = generateSlots({ doctor: me, mode: o.mode, clinicId: 'clinicId' in o ? o.clinicId : undefined, date, appointments, now });
      total += s.length;
      open += s.filter((x) => x.available).length;
    }
    return { open, total };
  };

  return (
    <Screen>
      <Text style={font.h1}>{t('tabAvailability')}</Text>
      <Text style={[font.body, { color: colors.textMuted, marginTop: -spacing.sm }]}>Patients can only book the slots you set here. Changes never cancel existing bookings.</Text>

      {stranded.length ? (
        <Card style={{ gap: spacing.sm, borderColor: colors.warning }}>
          <Notice tone="warning" icon="calendar-alert" text={`${stranded.length} booking(s) are outside your current timings or leave. Reschedule or cancel each one.`} />
          {stranded.map((a) => (
            <AppointmentRow key={a.id} a={a} showDate />
          ))}
        </Card>
      ) : null}

      <Columns>
        <View style={{ gap: spacing.lg }}>
          <SectionHeader title="Clinic timings" />
          {me.schedules.map((s) => {
            const c = clinics.find((x) => x.id === s.clinicId);
            return (
              <Card key={s.clinicId} onPress={() => router.push(`/schedule/${s.clinicId}`)} style={{ gap: spacing.sm }}>
                <Row>
                  <Icon name="hospital-building" size={20} color={colors.offline} />
                  <Text style={[font.bodyStrong, { flex: 1 }]}>{clinicName(s.clinicId)}</Text>
                  {!me.offlineAvailable ? <Badge label="PAUSED" tone="warning" /> : null}
                  <Icon name="pencil-outline" size={18} color={colors.primary} />
                </Row>
                <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{c?.address}</Text>
                <Days days={s.visitingDays} />
                <Text style={font.small}>
                  {s.morning ? `Morning ${formatTime(s.morning.start)}–${formatTime(s.morning.end)}` : 'No morning session'}
                  {'  ·  '}
                  {s.evening ? `Evening ${formatTime(s.evening.start)}–${formatTime(s.evening.end)}` : 'No evening session'}
                </Text>
              </Card>
            );
          })}
          {me.schedules.length === 0 ? <Text style={[font.small, { color: colors.textMuted }]}>You aren’t linked to a clinic yet.</Text> : null}
          <Button
            title="Request a new clinic location"
            icon="map-marker-plus-outline"
            variant="ghost"
            size="sm"
            onPress={() => router.push('/support')}
          />

          <SectionHeader title="Online consultation hours" />
          <Card onPress={() => router.push('/schedule/online')} style={{ gap: spacing.sm }}>
            <Row>
              <Icon name="video-outline" size={20} color={colors.online} />
              <Text style={[font.bodyStrong, { flex: 1 }]}>Online consults</Text>
              {me.onlineAvailable ? <Badge label="ON" tone="success" /> : <Badge label="OFF" tone="neutral" />}
              <Icon name="pencil-outline" size={18} color={colors.primary} />
            </Row>
            {me.onlineSchedule ? (
              <>
                <Days days={me.onlineSchedule.days} />
                <Text style={font.small}>{formatTime(me.onlineSchedule.start)}–{formatTime(me.onlineSchedule.end)}</Text>
              </>
            ) : (
              <Text style={[font.small, { color: colors.textMuted }]}>Not set up. Tap to add online hours.</Text>
            )}
          </Card>

          <SectionHeader title="Slot length" />
          <Row style={{ flexWrap: 'wrap' }}>
            {SLOT_LENGTHS.map((n) => (
              <Chip key={n} label={`${n} min`} selected={me.slotMinutes === n} onPress={() => setSlotLength(n)} />
            ))}
          </Row>
        </View>

        <View style={{ gap: spacing.lg }}>
          <SectionHeader title={t('leave')} action="Add leave" onAction={() => router.push('/leave')} />
          {leaves.length ? (
            leaves.map((l) => (
              <Card key={l.id} style={{ gap: 4 }}>
                <Row>
                  <Icon name="calendar-remove-outline" size={20} color={colors.danger} />
                  <Text style={[font.bodyStrong, { flex: 1 }]}>{l.from === l.to ? formatDate(l.from) : `${formatDate(l.from)} – ${formatDate(l.to)}`}</Text>
                  <Button
                    title="Remove"
                    variant="ghost"
                    size="sm"
                    onPress={() => confirmAction('Remove this leave?', 'These dates will open for booking again.', 'Remove', () => removeLeave(l.id))}
                  />
                </Row>
                <Text style={[font.small, { color: colors.textMuted }]}>
                  {l.scope === 'all' ? 'All clinics + online' : l.scope === 'online' ? 'Online only' : clinicName(l.scope)}{l.reason ? ` · ${l.reason}` : ''}
                </Text>
              </Card>
            ))
          ) : (
            <Card>
              <Text style={[font.body, { color: colors.textMuted }]}>No upcoming leave. Add leave to stop new bookings on those dates.</Text>
            </Card>
          )}
          <Button title="Add leave / block dates" icon="calendar-remove-outline" variant="secondary" onPress={() => router.push('/leave')} />

          <SectionHeader title="Next 7 days (as patients see it)" />
          <Card padded={false}>
            {week.map((d, i) => {
              const { open, total } = openFor(d);
              return (
                <Row key={d} style={{ padding: spacing.md, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
                  <Text style={[font.bodyStrong, { width: 110 }]}>{d === today ? 'Today' : formatDate(d)}</Text>
                  <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceMuted, overflow: 'hidden' }}>
                    <View style={{ width: total ? `${((total - open) / total) * 100}%` : '0%', height: 8, backgroundColor: colors.primary }} />
                  </View>
                  <Text style={[font.small, { color: total ? colors.textMuted : colors.textFaint, width: 92, textAlign: 'right' }]}>{total ? `${open} of ${total} open` : 'Not working'}</Text>
                </Row>
              );
            })}
          </Card>
        </View>
      </Columns>
    </Screen>
  );
}
