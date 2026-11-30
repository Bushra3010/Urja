import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { clinicName, Columns, confirmAction, ModeBadge, showMessage, statusInfo } from '@/components/common';
import { Avatar, Badge, Button, Card, Chip, Divider, EmptyState, Header, Input, KeyValue, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatDateTime, formatTime, fromISODate, initials, rupees, toISODate, toMinutes } from '@urja/shared/format';
import { fitsSchedule, isUpcoming } from '@urja/shared/scheduling';

const REASONS = ['Medical emergency', 'Doctor unavailable', 'Clinic closed', 'Patient requested'];

export default function AppointmentDetail() {
  const t = useT();
  const me = useMe();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { appointments, prescriptions, patients, checkIn, markNoShow, cancelAppointment, markCollected, completeWithoutPrescription } = useDoctor();
  const [now] = useState(() => new Date());
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const a = appointments.find((x) => x.id === id);

  if (!a) {
    return (
      <Screen>
        <Header title="Appointment" />
        <EmptyState icon="calendar-remove-outline" title="Appointment not found" />
      </Screen>
    );
  }

  const st = statusInfo(a);
  const start = fromISODate(a.date);
  start.setMinutes(toMinutes(a.time));
  const started = start.getTime() <= now.getTime();
  const confirmed = a.status === 'confirmed';
  const isToday = a.date === toISODate(now);
  const stranded = confirmed && isUpcoming(a, now) && !fitsSchedule(me, a);
  const profile = patients.find((p) => p.id === a.patient.id);
  const history = appointments.filter((x) => x.patient.id === a.patient.id && x.id !== a.id && x.status === 'completed').sort((x, y) => y.date.localeCompare(x.date));
  const rx = prescriptions.find((p) => p.id === a.prescriptionId);

  const doCancel = () => {
    if (!reason.trim()) return showMessage('Add a reason', 'The patient sees this reason in their app.');
    confirmAction('Cancel this appointment?', `${a.patient.name} will be notified${a.paymentStatus === 'paid' && a.fee ? ` and refunded ${rupees(a.fee)}` : ''}.`, 'Cancel appointment', () => {
      const r = cancelAppointment(a.id, reason.trim());
      if (!r.ok) showMessage(r.error);
      setCancelling(false);
    }, true);
  };

  return (
    <Screen>
      <Header title={`${formatDate(a.date)} · ${formatTime(a.time)}`} subtitle={a.id} right={<Badge label={st.label} tone={st.tone} />} />

      <Columns>
        <View style={{ gap: spacing.lg }}>
          <Card style={{ gap: spacing.md }}>
            <Row gap={spacing.md}>
              <Avatar label={initials(a.patient.name)} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={font.h3}>{a.patient.name}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{a.patient.age} yrs · {a.patient.gender}</Text>
                <Row gap={6} style={{ marginTop: 2 }}>
                  <ModeBadge a={a} />
                  {a.followUpOf ? <Badge label="FOLLOW-UP" tone="neutral" /> : null}
                  {history.length ? <Badge label={`${history.length} PAST VISIT${history.length > 1 ? 'S' : ''}`} tone="info" /> : <Badge label="NEW PATIENT" tone="success" />}
                </Row>
              </View>
            </Row>
            {a.concern ? (
              <View style={{ gap: 2 }}>
                <Text style={[font.tiny, { color: colors.textMuted }]}>CONCERN</Text>
                <Text style={font.body}>{a.concern}</Text>
              </View>
            ) : null}
            {profile?.allergies.length ? <Notice tone="danger" icon="alert-outline" text={`Allergies: ${profile.allergies.join(', ')}`} /> : null}
            <Row>
              <Button title={t('viewRecord')} icon="folder-account-outline" variant="secondary" size="sm" onPress={() => router.push(`/patient/${a.patient.id}`)} style={{ flex: 1 }} />
              {a.patient.phone && confirmed ? (
                <Button title="Call" icon="phone-outline" variant="outline" size="sm" onPress={() => Linking.openURL(`tel:+91${a.patient.phone}`)} />
              ) : null}
            </Row>
          </Card>

          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="When" v={`${formatDate(a.date)}, ${formatTime(a.time)}`} />
            <KeyValue k="Where" v={a.mode === 'online' ? 'Online consultation' : clinicName(a.clinicId)} />
            {a.rescheduledFrom ? <KeyValue k="Moved from" v={`${formatDate(a.rescheduledFrom.date)}, ${formatTime(a.rescheduledFrom.time)}`} /> : null}
            {a.checkedInAt ? <KeyValue k="Arrived" v={formatDateTime(a.checkedInAt)} /> : null}
            <Divider />
            <KeyValue k="Fee" v={a.fee ? rupees(a.fee) : 'Free follow-up'} />
            <KeyValue
              k="Payment"
              v={a.paymentStatus === 'pay_at_clinic' ? 'To collect at clinic' : a.paymentStatus === 'refunded' ? 'Refunded' : a.paymentStatus === 'failed' ? 'Failed' : 'Paid online'}
            />
          </Card>

          {a.status === 'cancelled' ? (
            <Notice tone="danger" icon="close-circle-outline" text={`Cancelled by ${a.cancelledBy ?? 'patient'}${a.cancelReason ? `: ${a.cancelReason}` : ''}.`} />
          ) : null}
        </View>

        <View style={{ gap: spacing.lg }}>
          {confirmed ? (
            <>
              <SectionHeader title="Actions" />
              {stranded ? <Notice tone="warning" icon="calendar-alert" text="This booking is outside your current timings or leave. Reschedule or cancel it so the patient isn’t left waiting." /> : null}
              {a.mode === 'online' ? (
                <>
                  <Button title={t('startConsult')} icon="video" onPress={() => router.push(`/consult/${a.id}`)} />
                  {!started ? <Text style={[font.small, { color: colors.textMuted }]}>The patient is notified when you open the consultation room.</Text> : null}
                </>
              ) : !a.checkedInAt && isToday ? (
                <Button title={t('checkIn')} icon="account-check-outline" onPress={() => checkIn(a.id)} />
              ) : null}
              <Button
                title={t('writePrescription')}
                icon="file-document-edit-outline"
                variant={a.mode === 'offline' && a.checkedInAt ? 'primary' : 'secondary'}
                onPress={() => router.push({ pathname: '/prescription/new', params: { appointmentId: a.id } })}
              />
              <Button
                title="Complete without prescription"
                icon="check"
                variant="ghost"
                size="sm"
                onPress={() => confirmAction('Mark as completed?', 'Use this for consultations that did not need a prescription.', 'Complete', () => completeWithoutPrescription(a.id))}
              />
              {a.paymentStatus === 'pay_at_clinic' ? (
                <Button title={`Fee collected (${rupees(a.fee)})`} icon="cash-check" variant="outline" onPress={() => markCollected(a.id)} />
              ) : null}
              <Row>
                <Button title={t('reschedule')} icon="calendar-edit" variant="outline" size="sm" onPress={() => router.push(`/reschedule/${a.id}`)} style={{ flex: 1 }} />
                {started ? (
                  <Button
                    title={t('markNoShow')}
                    icon="account-cancel-outline"
                    variant="outline"
                    size="sm"
                    style={{ flex: 1 }}
                    onPress={() => confirmAction('Mark as no-show?', `${a.patient.name} did not attend.`, 'Mark no-show', () => markNoShow(a.id))}
                  />
                ) : null}
              </Row>
              {!cancelling ? (
                <Button title={t('cancel')} icon="close" variant="danger" size="sm" onPress={() => setCancelling(true)} />
              ) : (
                <Card style={{ gap: spacing.md, borderColor: colors.danger }}>
                  <Text style={font.bodyStrong}>Reason for cancelling</Text>
                  <Row style={{ flexWrap: 'wrap' }}>
                    {REASONS.map((r) => (
                      <Chip key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />
                    ))}
                  </Row>
                  <Input placeholder="Or type a reason" value={REASONS.includes(reason) ? '' : reason} onChangeText={setReason} />
                  <Notice tone="info" text="Prefer rescheduling where possible. Paid appointments are refunded in full when you cancel." />
                  <Row>
                    <Button title="Keep" variant="ghost" size="sm" onPress={() => setCancelling(false)} style={{ flex: 1 }} />
                    <Button title="Cancel appointment" variant="danger" size="sm" onPress={doCancel} style={{ flex: 1 }} />
                  </Row>
                </Card>
              )}
            </>
          ) : null}

          {a.status === 'completed' ? (
            <>
              <SectionHeader title="Outcome" />
              {rx ? (
                <Card onPress={() => router.push(`/prescription/${rx.id}`)} style={{ gap: 4 }}>
                  <Row>
                    <Text style={[font.bodyStrong, { flex: 1 }]}>Prescription {rx.id}</Text>
                    <Badge label={`${rx.medicines.length} MEDICINES`} tone="neutral" />
                  </Row>
                  <Text style={[font.small, { color: colors.textMuted }]}>{rx.diagnosis}</Text>
                  {rx.followUpDate ? <Text style={[font.small, { color: colors.primary }]}>Follow-up suggested: {formatDate(rx.followUpDate)}</Text> : null}
                </Card>
              ) : (
                <Notice text="Completed without a prescription." />
              )}
              <Button
                title={t('bookFollowUp')}
                icon="calendar-plus"
                variant="secondary"
                onPress={() => router.push({ pathname: '/follow-up', params: { patientId: a.patient.id, followUpOf: a.id, date: rx?.followUpDate ?? '' } })}
              />
              {a.paymentStatus === 'pay_at_clinic' ? <Button title={`Fee collected (${rupees(a.fee)})`} icon="cash-check" variant="outline" onPress={() => markCollected(a.id)} /> : null}
            </>
          ) : null}

          {history.length ? (
            <>
              <SectionHeader title="Previous visits" />
              {history.slice(0, 3).map((h) => (
                <Card key={h.id} onPress={() => router.push(`/appointment/${h.id}`)} style={{ gap: 2 }}>
                  <Row>
                    <Text style={[font.bodyStrong, { flex: 1 }]}>{formatDate(h.date)}</Text>
                    <ModeBadge a={h} />
                  </Row>
                  <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>
                    {prescriptions.find((p) => p.id === h.prescriptionId)?.diagnosis ?? h.concern}
                  </Text>
                </Card>
              ))}
            </>
          ) : null}
        </View>
      </Columns>
    </Screen>
  );
}
