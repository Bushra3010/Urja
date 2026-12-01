import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { DateStrip, SlotGrid, useSlotPicker } from '@/components/booking';
import { confirmAction } from '@/components/domain';
import { Avatar, Badge, Button, Card, Divider, EmptyState, Header, Icon, KeyValue, Notice, Row, Screen } from '@/components/ui';
import { clinics, doctors } from '@/data/catalog';
import { doctorPhoto } from '@/data/images';
import { useT } from '@/i18n';
import { isOfflineMethod, paymentLabel } from '@/services/payments';
import { canModify, isUpcoming } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatDateTime, formatTime, initials, rupees } from '@/utils/format';
import { openMaps } from '@/utils/maps';

export default function AppointmentDetail() {
  const t = useT();
  const { id, new: isNew, reschedule } = useLocalSearchParams<{ id: string; new?: string; reschedule?: string }>();
  const { appointments, cancelAppointment, rescheduleAppointment } = useApp();
  const a = appointments.find((x) => x.id === id);
  const doctor = doctors.find((d) => d.id === a?.doctorId);
  const clinic = clinics.find((c) => c.id === a?.clinicId);

  const [rescheduling, setRescheduling] = useState(reschedule === '1');
  const { dates, slotsFor, firstOpenDate } = useSlotPicker({ doctor, mode: a?.mode, clinicId: a?.clinicId, appointments, ignoreAppointmentId: a?.id });
  const [pickedDate, setDate] = useState<string>();
  const [pickedTime, setTime] = useState<string>();
  const [error, setError] = useState<string>();
  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : firstOpenDate;
  const rescheduleSlots = slotsFor(date);
  const time = rescheduleSlots.some((s) => s.time === pickedTime && s.available) ? pickedTime : undefined;

  if (!a || !doctor) {
    return (
      <Screen>
        <Header title="Appointment" />
        <EmptyState icon="calendar-question" title="Appointment not found" />
      </Screen>
    );
  }

  const modifiable = canModify(a);
  const upcoming = isUpcoming(a);

  const doReschedule = () => {
    if (!date || !time) return;
    const res = rescheduleAppointment(a.id, date, time);
    if (!res.ok) setError(res.error);
    else {
      setRescheduling(false);
      setError(undefined);
    }
  };

  return (
    <Screen>
      <Header title={isNew ? t('bookingConfirmed') : 'Appointment'} subtitle={`ID: ${a.id}`} back={!isNew} />

      {isNew ? (
        <Card style={{ alignItems: 'center', gap: spacing.sm, backgroundColor: colors.successLight, borderColor: colors.successLight }}>
          <Icon name="check-decagram" size={56} color={colors.success} />
          <Text style={[font.h2, { color: colors.success }]}>{t('bookingConfirmed')}</Text>
          <Text style={[font.small, { color: colors.textMuted, textAlign: 'center' }]}>
            Confirmation sent by SMS{a.mode === 'online' ? ' and WhatsApp. Join from this screen at your slot time.' : ' and WhatsApp. Please arrive 10 minutes early.'}
          </Text>
        </Card>
      ) : null}

      <Card style={{ gap: spacing.md }}>
        <Row>
          <Avatar label={initials(doctor.name)} size={52} source={doctorPhoto(doctor.id)} />
          <View style={{ flex: 1 }}>
            <Text style={font.bodyStrong}>{doctor.name}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>{doctor.specialization}</Text>
          </View>
          <Badge label={a.status === 'no_show' ? 'MISSED' : a.status.toUpperCase()} tone={a.status === 'cancelled' ? 'danger' : a.status === 'no_show' ? 'warning' : a.status === 'completed' ? 'neutral' : 'success'} />
        </Row>
        <Divider />
        <KeyValue k="Date" v={formatDate(a.date)} />
        <KeyValue k="Time" v={formatTime(a.time)} />
        {a.rescheduledFrom ? <KeyValue k="Rescheduled from" v={`${formatDate(a.rescheduledFrom.date)}, ${formatTime(a.rescheduledFrom.time)}`} /> : null}
        <KeyValue k="Type" v={a.mode === 'online' ? 'Online consultation' : 'In-clinic visit'} />
        <KeyValue k="Patient" v={`${a.patient.name}, ${a.patient.age} yrs`} />
        {a.concern ? <KeyValue k="Concern" v={a.concern} /> : null}
      </Card>

      {clinic ? (
        <Card style={{ gap: spacing.sm }}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name="hospital-building" size={20} color={colors.offline} />
            <View style={{ flex: 1 }}>
              <Text style={font.bodyStrong}>{clinic.name}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{clinic.address}</Text>
            </View>
          </Row>
          <Button size="sm" variant="outline" icon="directions" title={t('getDirections')} onPress={() => openMaps(clinic)} />
        </Card>
      ) : null}

      <Card style={{ gap: spacing.sm }}>
        <Text style={font.h3}>Payment</Text>
        <KeyValue k="Method" v={paymentLabel(a.paymentMethod)} />
        <KeyValue
          k="Status"
          v={a.paymentStatus === 'paid' ? 'Paid' : a.paymentStatus === 'pay_at_clinic' ? 'Pay at clinic' : a.paymentStatus === 'refunded' ? 'Refund initiated' : 'Failed'}
        />
        <KeyValue k={t('total')} v={rupees(a.fee)} strong />
        {a.paymentStatus === 'paid' || a.paymentStatus === 'refunded' ? (
          <Button size="sm" variant="ghost" icon="receipt-text-outline" title="View digital receipt" onPress={() => router.push({ pathname: '/receipt', params: { kind: 'appointment', id: a.id } })} />
        ) : null}
      </Card>

      {a.status === 'confirmed' && a.mode === 'online' && upcoming ? (
        <Button icon="video" title={t('joinConsultation')} onPress={() => router.push(`/consult/${a.id}`)} />
      ) : null}

      {a.status === 'confirmed' && upcoming ? (
        modifiable ? (
          <>
            {rescheduling ? (
              <Card style={{ gap: spacing.md }}>
                <Text style={font.h3}>Pick a new time</Text>
                <DateStrip dates={dates} value={date} onChange={setDate} />
                <SlotGrid slots={rescheduleSlots} value={time} onChange={setTime} />
                {error ? <Notice tone="danger" text={error} /> : null}
                <Row>
                  <Button style={{ flex: 1 }} variant="ghost" title={t('cancel')} onPress={() => setRescheduling(false)} />
                  <Button style={{ flex: 1 }} title={t('confirm')} disabled={!time} onPress={doReschedule} />
                </Row>
              </Card>
            ) : (
              <Row>
                <Button style={{ flex: 1 }} variant="secondary" icon="calendar-edit" title={t('reschedule')} onPress={() => setRescheduling(true)} />
                <Button
                  style={{ flex: 1 }}
                  variant="danger"
                  icon="close-circle-outline"
                  title={t('cancel')}
                  onPress={() =>
                    confirmAction(
                      t('cancelAppointment'),
                      a.paymentStatus === 'paid' ? `₹${a.fee} will be refunded to ${paymentLabel(a.paymentMethod)} within 5–7 working days.` : 'Are you sure you want to cancel?',
                      t('cancelAppointment'),
                      () => cancelAppointment(a.id),
                    )
                  }
                />
              </Row>
            )}
          </>
        ) : (
          <Notice tone="warning" text="Changes are allowed up to 2 hours before the appointment. Please call the clinic for help." />
        )
      ) : null}

      {a.status === 'completed' ? (
        <Row>
          <Button style={{ flex: 1 }} variant="secondary" icon="file-document-outline" title="Prescription" onPress={() => router.push('/records')} />
          <Button style={{ flex: 1 }} icon="calendar-refresh" title={t('followUp')} onPress={() => router.push({ pathname: '/book/[doctorId]', params: { doctorId: a.doctorId, mode: a.mode, cityId: a.cityId, clinicId: a.clinicId } })} />
        </Row>
      ) : null}

      {isNew ? <Button variant="ghost" title="Go to my appointments" onPress={() => router.replace('/appointments')} /> : null}
      <Text style={[font.tiny, { color: colors.textFaint, textAlign: 'center' }]}>
        Booked {formatDateTime(a.createdAt)}{isOfflineMethod(a.paymentMethod) ? ' · pay at clinic' : ''}
      </Text>
    </Screen>
  );
}
