import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { showMessage } from '@/components/common';
import { SlotPicker, type SlotChoice } from '@/components/SlotPicker';
import { Button, Card, EmptyState, Header, Notice, Row, Screen } from '@/components/ui';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatTime, rupees } from '@urja/shared/format';

export default function FollowUp() {
  const { patientId, followUpOf, date } = useLocalSearchParams<{ patientId: string; followUpOf?: string; date?: string }>();
  const me = useMe();
  const { appointments, patients, bookFollowUp } = useDoctor();
  const p = patients.find((x) => x.id === patientId);
  const prev = appointments.find((a) => a.id === followUpOf);
  const [choice, setChoice] = useState<SlotChoice>({ mode: prev?.mode ?? (me.onlineAvailable ? 'online' : 'offline'), clinicId: prev?.clinicId ?? (me.onlineAvailable ? undefined : me.schedules[0]?.clinicId), date: date || undefined });
  const [free, setFree] = useState(true);

  if (!p) {
    return (
      <Screen>
        <Header title="Book follow-up" />
        <EmptyState icon="account-question-outline" title="Patient not found" />
      </Screen>
    );
  }

  const fee = choice.mode === 'online' ? me.fees.online : me.fees.offline;
  const book = () => {
    if (!choice.date || !choice.time) return;
    const r = bookFollowUp({ patientId: p.id, mode: choice.mode, clinicId: choice.clinicId, date: choice.date, time: choice.time, followUpOf: followUpOf || undefined, free });
    if (!r.ok) return showMessage('Could not book', r.error);
    router.replace(`/appointment/${r.id}`);
  };

  return (
    <Screen footer={<Button title={choice.time && choice.date ? `Book ${formatDate(choice.date)}, ${formatTime(choice.time)}` : 'Pick a slot'} disabled={!choice.time} onPress={book} />}>
      <Header title="Book follow-up" subtitle={p.name} />
      {date ? <Notice icon="calendar-star" text={`Suggested in prescription: ${formatDate(date)}. The nearest open day is preselected.`} /> : null}
      <SlotPicker doctor={me} appointments={appointments} value={choice} onChange={setChoice} />
      <Card>
        <Row>
          <View style={{ flex: 1 }}>
            <Text style={font.bodyStrong}>Free follow-up</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>{free ? 'No fee for the patient.' : `Patient pays ${rupees(fee)}${choice.mode === 'online' ? ' online before the consult' : ' at the clinic'}.`}</Text>
          </View>
          <Switch value={free} onValueChange={setFree} trackColor={{ true: colors.primary }} accessibilityLabel="Free follow-up" />
        </Row>
      </Card>
      <Text style={[font.small, { color: colors.textFaint, marginTop: -spacing.sm }]}>The patient gets a confirmation and a reminder the day before.</Text>
    </Screen>
  );
}
