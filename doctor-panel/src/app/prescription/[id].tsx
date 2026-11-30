import { router, useLocalSearchParams } from 'expo-router';
import { Share, Text, View } from 'react-native';

import { timingLabel } from '@/components/MedicineEditor';
import { Badge, Button, Card, Divider, EmptyState, Header, Icon, KeyValue, Notice, Row, Screen } from '@/components/ui';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatDateTime } from '@urja/shared/format';

export default function PrescriptionView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const { prescriptions, patients } = useDoctor();
  const rx = prescriptions.find((p) => p.id === id);
  if (!rx) {
    return (
      <Screen>
        <Header title="Prescription" />
        <EmptyState icon="file-remove-outline" title="Prescription not found" />
      </Screen>
    );
  }
  const p = patients.find((x) => x.id === rx.patientId);

  const text = [
    `URJA Ayurveda — Prescription ${rx.id}`,
    `${me.name}, ${me.qualification}`,
    `Patient: ${rx.patientName}${p ? `, ${p.age} yrs` : ''} · ${formatDate(rx.date)}`,
    `Diagnosis: ${rx.diagnosis}`,
    ...rx.medicines.map((m, i) => `${i + 1}. ${m.name} — ${m.dose}, ${m.frequency}, ${timingLabel[m.timing]}${m.anupana ? ` with ${m.anupana}` : ''}, ${m.durationDays} days`),
    rx.diet ? `Diet: ${rx.diet}` : '',
    rx.lifestyle ? `Lifestyle: ${rx.lifestyle}` : '',
    rx.yoga ? `Yoga: ${rx.yoga}` : '',
    rx.followUpDate ? `Follow-up: ${formatDate(rx.followUpDate)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <Screen>
      <Header title="Prescription" subtitle={rx.id} right={<Badge label="SIGNED" tone="success" />} />
      <Card style={{ gap: spacing.md }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Row>
              <Icon name="leaf" size={22} color={colors.accent} />
              <Text style={[font.h3, { color: colors.primary, letterSpacing: 2 }]}>URJA AYURVEDA</Text>
            </Row>
            <Text style={font.bodyStrong}>{me.name}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>{me.qualification} · {me.specialization}</Text>
          </View>
          <Text style={[font.small, { color: colors.textMuted }]}>{formatDate(rx.date)}</Text>
        </Row>
        <Divider />
        <KeyValue k="Patient" v={`${rx.patientName}${p ? ` · ${p.age} yrs · ${p.gender}` : ''}`} />
        {rx.vitals?.bp || rx.vitals?.pulse || rx.vitals?.weightKg ? (
          <KeyValue k="Vitals" v={[rx.vitals.bp && `BP ${rx.vitals.bp}`, rx.vitals.pulse && `Pulse ${rx.vitals.pulse}`, rx.vitals.weightKg && `${rx.vitals.weightKg} kg`].filter(Boolean).join(' · ')} />
        ) : null}
        {rx.complaints ? <KeyValue k="Complaints" v={rx.complaints} /> : null}
        <KeyValue k="Diagnosis" v={rx.diagnosis} />
        {rx.vikriti?.length ? <KeyValue k="Vikriti" v={rx.vikriti.map((d) => d[0].toUpperCase() + d.slice(1)).join(', ')} /> : null}
        <Divider />
        <Text style={[font.h1, { color: colors.primary }]}>℞</Text>
        {rx.medicines.map((m, i) => (
          <View key={i} style={{ gap: 2 }}>
            <Row>
              <Text style={[font.bodyStrong, { flex: 1 }]}>{i + 1}. {m.name}</Text>
              {m.productId ? <Badge label="ORDER IN APP" tone="gold" /> : null}
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]}>
              {m.dose} · {m.frequency} · {timingLabel[m.timing]}{m.anupana ? ` · with ${m.anupana}` : ''} · {m.durationDays} days
            </Text>
          </View>
        ))}
        {rx.diet || rx.lifestyle || rx.yoga ? <Divider /> : null}
        {rx.diet ? <Advice title="Diet" body={rx.diet} /> : null}
        {rx.lifestyle ? <Advice title="Lifestyle" body={rx.lifestyle} /> : null}
        {rx.yoga ? <Advice title="Yoga & pranayama" body={rx.yoga} /> : null}
        {rx.followUpDate ? <Notice icon="calendar-star" text={`Follow-up around ${formatDate(rx.followUpDate)}`} /> : null}
        <Divider />
        <Text style={[font.small, { color: colors.textFaint }]}>Digitally signed by {me.name} · {formatDateTime(rx.createdAt)}</Text>
      </Card>

      {rx.privateNotes ? (
        <Card style={{ gap: 4, backgroundColor: colors.surfaceMuted }}>
          <Row>
            <Icon name="lock-outline" size={16} color={colors.textMuted} />
            <Text style={[font.tiny, { color: colors.textMuted }]}>PRIVATE NOTES — NOT SHARED WITH PATIENT</Text>
          </Row>
          <Text style={font.body}>{rx.privateNotes}</Text>
        </Card>
      ) : null}

      <Row>
        <Button title="Share" icon="share-variant" variant="secondary" onPress={() => Share.share({ message: text })} style={{ flex: 1 }} />
        <Button
          title="Book follow-up"
          icon="calendar-plus"
          onPress={() => router.push({ pathname: '/follow-up', params: { patientId: rx.patientId, followUpOf: rx.appointmentId ?? '', date: rx.followUpDate ?? '' } })}
          style={{ flex: 1 }}
        />
      </Row>
      <Button title="Patient record" variant="ghost" icon="folder-account-outline" onPress={() => router.push(`/patient/${rx.patientId}`)} />
    </Screen>
  );
}

function Advice({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={[font.tiny, { color: colors.textMuted }]}>{title.toUpperCase()}</Text>
      <Text style={font.body}>{body}</Text>
    </View>
  );
}
