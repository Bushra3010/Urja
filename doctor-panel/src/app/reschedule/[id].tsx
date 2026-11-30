import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { goBack, showMessage } from '@/components/common';
import { SlotPicker, type SlotChoice } from '@/components/SlotPicker';
import { Button, Card, EmptyState, Header, KeyValue, Notice, Screen } from '@/components/ui';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatTime } from '@urja/shared/format';

export default function Reschedule() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const { appointments, rescheduleAppointment } = useDoctor();
  const a = appointments.find((x) => x.id === id);
  const [choice, setChoice] = useState<SlotChoice>({ mode: a?.mode ?? 'online', clinicId: a?.clinicId });

  if (!a || a.status !== 'confirmed') {
    return (
      <Screen>
        <Header title="Reschedule" />
        <EmptyState icon="calendar-remove-outline" title="This appointment can’t be rescheduled" />
      </Screen>
    );
  }

  const save = () => {
    if (!choice.date || !choice.time) return;
    const r = rescheduleAppointment(a.id, choice.date, choice.time);
    if (!r.ok) return showMessage('Could not reschedule', r.error);
    goBack('/appointments');
  };

  return (
    <Screen
      footer={
        <Button
          title={choice.time && choice.date ? `Move to ${formatDate(choice.date)}, ${formatTime(choice.time)}` : 'Pick a new slot'}
          disabled={!choice.time}
          onPress={save}
        />
      }
    >
      <Header title="Reschedule" subtitle={a.patient.name} />
      <Card style={{ gap: spacing.sm }}>
        <KeyValue k="Current slot" v={`${formatDate(a.date)}, ${formatTime(a.time)}`} />
      </Card>
      <Text style={font.h3}>New slot</Text>
      <SlotPicker doctor={me} appointments={appointments} value={choice} onChange={setChoice} lockMode ignoreAppointmentId={a.id} />
      <Notice text="The patient gets an SMS/WhatsApp and app notification with the new time. Payment carries over." />
      <Text style={[font.small, { color: colors.textFaint }]}>To change between online and in-clinic, cancel and book a new appointment.</Text>
    </Screen>
  );
}
