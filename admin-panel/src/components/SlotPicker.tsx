/** Mode → clinic → date → slot picker, using the same slot rules customers book with. */
import { useState } from 'react';
import { Text, View } from 'react-native';

import { availableDates, generateSlots } from '@urja/shared/scheduling';
import type { Appointment, Clinic, ConsultMode, Doctor } from '@urja/shared/types';
import { colors, font, spacing } from '@/theme';
import { DateStrip, SlotGrid } from './common';
import { Chip, Row } from './ui';

export type SlotChoice = { mode: ConsultMode; clinicId?: string; date?: string; time?: string };

export function SlotPicker({
  doctor,
  clinics,
  appointments,
  value,
  onChange,
  ignoreAppointmentId,
}: {
  doctor: Doctor;
  clinics: Clinic[];
  appointments: Appointment[];
  value: SlotChoice;
  onChange: (v: SlotChoice) => void;
  ignoreAppointmentId?: string;
}) {
  const [now] = useState(() => new Date());
  const open = (id: string) => clinics.find((c) => c.id === id)?.active !== false;
  const dates = availableDates(doctor, value.mode, value.clinicId, now);
  const date = value.date && dates.includes(value.date) ? value.date : dates[0];
  const slots = date ? generateSlots({ doctor, mode: value.mode, clinicId: value.clinicId, date, appointments, ignoreAppointmentId, now }) : [];

  const modes: { mode: ConsultMode; clinicId?: string; label: string }[] = [
    ...(doctor.onlineAvailable ? [{ mode: 'online' as const, label: 'Online' }] : []),
    ...(doctor.offlineAvailable
      ? doctor.schedules.filter((s) => open(s.clinicId)).map((s) => ({ mode: 'offline' as const, clinicId: s.clinicId, label: clinics.find((c) => c.id === s.clinicId)?.name.replace(/^URJA\s+/, '') ?? s.clinicId }))
      : []),
  ];

  return (
    <View style={{ gap: spacing.md }}>
      <Row style={{ flexWrap: 'wrap' }}>
        {modes.map((m) => (
          <Chip
            key={m.clinicId ?? 'online'}
            icon={m.mode === 'online' ? 'video-outline' : 'hospital-building'}
            label={m.label}
            selected={value.mode === m.mode && value.clinicId === m.clinicId}
            onPress={() => onChange({ mode: m.mode, clinicId: m.clinicId })}
          />
        ))}
      </Row>
      {dates.length ? (
        <>
          <DateStrip dates={dates} value={date ?? ''} onChange={(d) => onChange({ ...value, date: d, time: undefined })} />
          <SlotGrid slots={slots} value={value.date === date ? value.time : undefined} onChange={(t) => onChange({ ...value, date, time: t })} />
          <Text style={[font.small, { color: colors.textFaint }]}>Struck-through slots are booked or already past.</Text>
        </>
      ) : (
        <Text style={[font.body, { color: colors.textMuted }]}>The doctor has no working days in the next 2 weeks for this option.</Text>
      )}
    </View>
  );
}
