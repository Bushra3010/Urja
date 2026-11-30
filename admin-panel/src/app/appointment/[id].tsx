import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ReasonForm, useNames } from '@/components/admin';
import { appointmentStatus, Columns, goBack, paymentLabel, showMessage } from '@/components/common';
import { SlotPicker, type SlotChoice } from '@/components/SlotPicker';
import { Badge, Button, Card, Divider, EmptyState, Header, KeyValue, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatDateTime, formatTime, rupees } from '@urja/shared/format';
import { paidAtClinic } from '@urja/shared/payouts';
import { fitsSchedule } from '@urja/shared/scheduling';

export default function AppointmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useAdmin();
  const names = useNames();
  const [panel, setPanel] = useState<'none' | 'cancel' | 'reschedule'>('none');
  const a = s.appointments.find((x) => x.id === id);
  const [choice, setChoice] = useState<SlotChoice>(() => ({ mode: a?.mode ?? 'online', clinicId: a?.clinicId }));

  if (!a) {
    return (
      <Screen>
        <Header title="Appointment" />
        <EmptyState icon="calendar-remove-outline" title="Appointment not found" action="All appointments" onAction={() => router.replace('/appointments')} />
      </Screen>
    );
  }

  const doctor = s.doctors.find((d) => d.id === a.doctorId);
  const account = s.accounts.find((x) => x.doctorId === a.doctorId);
  const customer = s.customers.find((c) => c.id === a.patient.id);
  const refund = s.refunds.find((r) => r.refType === 'appointment' && r.refId === a.id);
  const st = appointmentStatus(a);
  const open = a.status === 'confirmed';
  const misfit = open && doctor && !fitsSchedule(doctor, a);
  const willRefund = a.paymentStatus === 'paid' && !paidAtClinic(a);

  const onReschedule = () => {
    if (!choice.date || !choice.time) return showMessage('Pick a new date and time.');
    const r = s.rescheduleAppointment(a.id, { mode: choice.mode, clinicId: choice.clinicId, date: choice.date, time: choice.time });
    if (!r.ok) return showMessage('Could not reschedule', r.error);
    setPanel('none');
    showMessage('Rescheduled', `${a.patient.name} and ${doctor?.name} will be notified of the new time: ${formatDate(choice.date)}, ${formatTime(choice.time)}.`);
  };

  return (
    <Screen>
      <Header title={a.id} subtitle={`${a.patient.name} · ${formatDate(a.date)}, ${formatTime(a.time)}`} right={<Badge label={st.label} tone={st.tone} />} />

      {account?.status === 'suspended' && open ? <Notice tone="danger" icon="account-cancel-outline" text={`${doctor?.name} is suspended. Reschedule this booking with another time once they're back, or cancel it so the patient is refunded.`} /> : null}
      {misfit ? <Notice tone="warning" icon="calendar-alert" text="This booking no longer fits the doctor's timings or leave. Reschedule or cancel it — the patient has not been told yet." /> : null}

      <Columns>
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Booking" />
          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="Doctor" v={names.doctor(a.doctorId)} />
            <KeyValue k="Type" v={a.mode === 'online' ? 'Online consultation' : 'Clinic visit'} />
            {a.mode === 'offline' ? <KeyValue k="Clinic" v={names.clinic(a.clinicId)} /> : null}
            <KeyValue k="Date & time" v={`${formatDate(a.date)}, ${formatTime(a.time)}`} />
            {a.rescheduledFrom ? <KeyValue k="Moved from" v={`${formatDate(a.rescheduledFrom.date)}, ${formatTime(a.rescheduledFrom.time)}`} /> : null}
            <KeyValue k="Booked on" v={formatDateTime(a.createdAt)} />
            {a.followUpOf ? <KeyValue k="Follow-up of" v={a.followUpOf} /> : null}
            {a.status === 'completed' ? <KeyValue k="Prescription" v={a.prescriptionId ? 'Issued' : 'Not issued'} /> : null}
            {a.status === 'cancelled' ? (
              <>
                <Divider />
                <KeyValue k="Cancelled by" v={a.cancelledBy === 'admin' ? 'URJA' : a.cancelledBy ?? '—'} />
                <Text style={[font.small, { color: colors.textMuted }]}>Reason: {a.cancelReason ?? '—'}</Text>
              </>
            ) : null}
          </Card>

          <SectionHeader title="Patient" />
          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="Name" v={a.patient.name} />
            <KeyValue k="Age / gender" v={`${a.patient.age} · ${a.patient.gender}`} />
            {a.patient.phone ? <KeyValue k="Phone" v={`+91 ${a.patient.phone}`} /> : null}
            {customer ? <Button title="Customer account" variant="secondary" size="sm" icon="account-outline" onPress={() => router.push(`/customer/${customer.id}`)} /> : null}
            <Text style={[font.tiny, { color: colors.textFaint }]}>Health concerns, prescriptions and reports are visible only to the patient and their doctor.</Text>
          </Card>
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Payment" />
          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="Fee" v={rupees(a.fee)} />
            <KeyValue k="Method" v={paymentLabel[a.paymentMethod] ?? a.paymentMethod} />
            <KeyValue k="Status" v={a.paymentStatus === 'pay_at_clinic' ? 'To pay at clinic' : a.paymentStatus} />
            {refund ? <KeyValue k="Refund" v={`${rupees(refund.amount)} · ${refund.status}`} /> : null}
          </Card>

          {open ? (
            <>
              <SectionHeader title="Actions" />
              {panel === 'none' ? (
                <Row style={{ flexWrap: 'wrap' }}>
                  <Button title="Reschedule" icon="calendar-edit" onPress={() => setPanel('reschedule')} style={{ flexGrow: 1 }} />
                  <Button title="Cancel booking" icon="close-circle-outline" variant="danger" onPress={() => setPanel('cancel')} style={{ flexGrow: 1 }} />
                </Row>
              ) : null}
              {panel === 'cancel' ? (
                <ReasonForm
                  title="Cancel this appointment?"
                  body={willRefund ? `${rupees(a.fee)} will be queued for refund to the patient's ${paymentLabel[a.paymentMethod]}. The patient and doctor are notified with your reason.` : 'Nothing was paid online, so there is no refund. The patient and doctor are notified with your reason.'}
                  presets={['Doctor unavailable', 'Clinic closed', 'Patient requested by phone', 'Duplicate booking']}
                  confirmLabel="Cancel appointment"
                  danger
                  onSubmit={(reason) => s.cancelAppointment(a.id, reason)}
                  onClose={() => setPanel('none')}
                />
              ) : null}
              {panel === 'reschedule' && doctor ? (
                <Card style={{ gap: spacing.md, borderColor: colors.primary, borderWidth: 1.5 }}>
                  <Text style={font.h3}>New time with {doctor.name}</Text>
                  <SlotPicker doctor={doctor} clinics={s.clinics} appointments={s.appointments} value={choice} onChange={setChoice} ignoreAppointmentId={a.id} />
                  {choice.mode !== a.mode ? <Notice tone="info" text={`Changing to ${choice.mode === 'online' ? 'online' : 'a clinic visit'}. The fee stays ${rupees(a.fee)}.`} /> : null}
                  <Row style={{ justifyContent: 'flex-end' }}>
                    <Button title="Back" variant="ghost" size="sm" onPress={() => setPanel('none')} />
                    <Button title="Confirm new time" size="sm" onPress={onReschedule} disabled={!choice.time} />
                  </Row>
                </Card>
              ) : null}
            </>
          ) : null}
        </View>
      </Columns>
      <Button title="Back to appointments" variant="ghost" onPress={() => goBack('/appointments')} />
    </Screen>
  );
}
