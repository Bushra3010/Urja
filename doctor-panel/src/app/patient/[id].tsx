import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { Columns, ModeBadge, statusInfo } from '@/components/common';
import { Avatar, Badge, Button, Card, Chip, EmptyState, Header, Icon, Input, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatTime, initials } from '@urja/shared/format';
import type { Dosha } from '@urja/shared/types';

const DOSHAS: Dosha[] = ['vata', 'pitta', 'kapha'];
const split = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

export default function PatientRecord() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { patients, appointments, prescriptions, reports, logAccess, updatePatientNotes } = useDoctor();
  const p = patients.find((x) => x.id === id);
  const [showPhone, setShowPhone] = useState(false);
  const [editing, setEditing] = useState(false);
  const [allergies, setAllergies] = useState('');
  const [conditions, setConditions] = useState('');
  const [prakriti, setPrakriti] = useState<Dosha[]>([]);

  useEffect(() => {
    if (id) logAccess(id, 'viewed_record');
  }, [id, logAccess]);

  if (!p) {
    return (
      <Screen>
        <Header title="Patient" />
        <EmptyState icon="account-question-outline" title="Patient not found" body="You can only open records of patients who booked with you." />
      </Screen>
    );
  }

  const visits = appointments.filter((a) => a.patient.id === p.id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const rxs = prescriptions.filter((r) => r.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const shared = reports.filter((r) => r.patientId === p.id);
  const lastVisit = visits.find((a) => a.status === 'completed');

  const startEdit = () => {
    setAllergies(p.allergies.join(', '));
    setConditions(p.conditions.join(', '));
    setPrakriti(p.prakriti ?? []);
    setEditing(true);
  };
  const saveEdit = () => {
    updatePatientNotes(p.id, { allergies: split(allergies), conditions: split(conditions), prakriti });
    setEditing(false);
  };

  return (
    <Screen>
      <Header title={p.name} subtitle="Confidential patient record" right={<Icon name="shield-lock-outline" size={22} color={colors.primary} />} />
      <Columns>
        <View style={{ gap: spacing.lg }}>
          <Card style={{ gap: spacing.md }}>
            <Row gap={spacing.md}>
              <Avatar label={initials(p.name)} size={60} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={font.h3}>{p.name}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{p.age} yrs · {p.gender}{p.city ? ` · ${p.city}` : ''}</Text>
                <Row>
                  <Text style={[font.small, { color: colors.textMuted }]}>{showPhone ? `+91 ${p.phone}` : `+91 ••••• ${p.phone.slice(-4)}`}</Text>
                  <Button title={showPhone ? 'Hide' : 'Show'} variant="ghost" size="sm" onPress={() => setShowPhone(!showPhone)} style={{ minHeight: 28, paddingHorizontal: 6 }} />
                </Row>
              </View>
            </Row>
            {!editing ? (
              <>
                <Row style={{ flexWrap: 'wrap' }} gap={6}>
                  {p.allergies.length ? p.allergies.map((x) => <Badge key={x} label={`ALLERGY: ${x.toUpperCase()}`} tone="danger" />) : <Badge label="NO KNOWN ALLERGIES" tone="neutral" />}
                  {p.prakriti?.length ? <Badge label={`PRAKRITI: ${p.prakriti.join('-').toUpperCase()}`} tone="gold" /> : null}
                </Row>
                <Text style={font.body}>{p.conditions.length ? p.conditions.join(' · ') : 'No conditions recorded'}</Text>
                <Button title="Edit clinical notes" icon="pencil-outline" variant="ghost" size="sm" onPress={startEdit} />
              </>
            ) : (
              <>
                <Input label="Allergies (comma separated)" value={allergies} onChangeText={setAllergies} />
                <Input label="Conditions (comma separated)" value={conditions} onChangeText={setConditions} />
                <Text style={[font.smallStrong, { color: colors.textMuted }]}>Prakriti</Text>
                <Row>
                  {DOSHAS.map((d) => (
                    <Chip key={d} label={d[0].toUpperCase() + d.slice(1)} selected={prakriti.includes(d)} onPress={() => setPrakriti(prakriti.includes(d) ? prakriti.filter((x) => x !== d) : [...prakriti, d])} />
                  ))}
                </Row>
                <Row>
                  <Button title="Cancel" variant="ghost" size="sm" onPress={() => setEditing(false)} style={{ flex: 1 }} />
                  <Button title={t('save')} size="sm" onPress={saveEdit} style={{ flex: 1 }} />
                </Row>
              </>
            )}
            <Row>
              <Button title={t('bookFollowUp')} icon="calendar-plus" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/follow-up', params: { patientId: p.id, followUpOf: lastVisit?.id ?? '' } })} style={{ flex: 1 }} />
              <Button title="Call" icon="phone-outline" size="sm" variant="outline" onPress={() => Linking.openURL(`tel:+91${p.phone}`)} />
            </Row>
          </Card>

          <SectionHeader title={`Shared reports (${shared.length})`} />
          {shared.length ? (
            shared.map((r) => (
              <Card key={r.id} onPress={() => logAccess(p.id, 'viewed_report')} style={{ gap: 2 }}>
                <Row>
                  <Icon name={r.kind === 'scan' ? 'radiology-box-outline' : 'test-tube'} size={20} color={colors.primary} />
                  <Text style={[font.bodyStrong, { flex: 1 }]}>{r.title}</Text>
                  <Text style={[font.small, { color: colors.textMuted }]}>{formatDate(r.date)}</Text>
                </Row>
                {r.summary ? <Text style={[font.small, { color: colors.textMuted }]}>{r.summary}</Text> : null}
              </Card>
            ))
          ) : (
            <Text style={[font.small, { color: colors.textMuted }]}>The patient hasn’t shared any reports with you.</Text>
          )}

          <SectionHeader title={`Prescriptions (${rxs.length})`} />
          {rxs.length ? (
            rxs.slice(0, 6).map((r) => (
              <Card key={r.id} onPress={() => router.push(`/prescription/${r.id}`)} style={{ gap: 2 }}>
                <Row>
                  <Text style={[font.bodyStrong, { flex: 1 }]}>{formatDate(r.date)}</Text>
                  <Badge label={`${r.medicines.length} MED`} tone="neutral" />
                </Row>
                <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{r.diagnosis}</Text>
              </Card>
            ))
          ) : (
            <Text style={[font.small, { color: colors.textMuted }]}>No prescriptions yet.</Text>
          )}
        </View>

        <View style={{ gap: spacing.lg }}>
          <SectionHeader title={`Visit history (${visits.length})`} />
          {visits.map((a) => {
            const st = statusInfo(a);
            const rx = prescriptions.find((r) => r.id === a.prescriptionId);
            return (
              <Card key={a.id} onPress={() => router.push(`/appointment/${a.id}`)} style={{ gap: 4 }}>
                <Row>
                  <Text style={[font.bodyStrong, { flex: 1 }]}>{formatDate(a.date)} · {formatTime(a.time)}</Text>
                  <Badge label={st.label} tone={st.tone} />
                </Row>
                <Row>
                  <ModeBadge a={a} />
                  <Text style={[font.small, { color: colors.textMuted, flex: 1 }]} numberOfLines={1}>{rx?.diagnosis ?? a.concern}</Text>
                </Row>
              </Card>
            );
          })}
          <Notice icon="history" text="Every time you open this record it is added to your data-access log (More → Privacy)." />
        </View>
      </Columns>
    </Screen>
  );
}
