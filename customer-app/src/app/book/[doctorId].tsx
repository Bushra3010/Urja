/**
 * Appointment booking: Doctor → Mode → City → Clinic → Date → Slot → Patient → Payment → Confirm.
 * Every step is on one scrolling page so users can see and change earlier choices at any time.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DateStrip, PaymentMethodList, PaymentSheet, SlotGrid, useSlotPicker } from '@/components/booking';
import { showMessage, useRequireAuth } from '@/components/domain';
import { Avatar, Button, Card, Chip, EmptyState, Header, Icon, Input, KeyValue, Notice, Row, Screen } from '@/components/ui';
import { cities, clinics, doctors } from '@/data/catalog';
import { useT } from '@/i18n';
import { isOfflineMethod } from '@/services/payments';
import { bookingErrorMessage, validateBooking } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, spacing } from '@/theme';
import type { ConsultMode, Patient, PaymentMethodId } from '@/types';
import { formatDate, formatTime, initials, rupees } from '@/utils/format';

function Step({ n, title, children, done }: { n: number; title: string; children: React.ReactNode; done?: boolean }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Row>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: done ? colors.success : colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          {done ? <Icon name="check" size={16} color="#fff" /> : <Text style={[font.smallStrong, { color: '#fff' }]}>{n}</Text>}
        </View>
        <Text style={font.h3}>{title}</Text>
      </Row>
      {children}
    </View>
  );
}

export default function Book() {
  const t = useT();
  const params = useLocalSearchParams<{ doctorId: string; mode?: ConsultMode; cityId?: string; clinicId?: string }>();
  const { appointments, family, user, bookAppointment, recordFailedPayment, saveFamilyMember } = useApp();
  const requireAuth = useRequireAuth();
  const doctor = doctors.find((d) => d.id === params.doctorId);

  const modes: ConsultMode[] = doctor ? ([doctor.onlineAvailable && 'online', doctor.offlineAvailable && 'offline'].filter(Boolean) as ConsultMode[]) : [];
  const [mode, setMode] = useState<ConsultMode | undefined>(params.mode && modes.includes(params.mode) ? params.mode : modes.length === 1 ? modes[0] : undefined);

  const doctorClinics = useMemo(() => clinics.filter((c) => doctor?.schedules.some((s) => s.clinicId === c.id)), [doctor]);
  const doctorCities = cities.filter((c) => doctorClinics.some((cl) => cl.cityId === c.id));
  const [cityId, setCityId] = useState<string | undefined>(params.cityId ?? (doctorCities.length === 1 ? doctorCities[0].id : undefined));
  const cityClinics = doctorClinics.filter((c) => c.cityId === cityId);
  const [pickedClinicId, setClinicId] = useState<string | undefined>(params.clinicId);
  // Derived: auto-select the only clinic in a city; drop a pick that isn't in the chosen city.
  const clinicId = cityClinics.length === 1 ? cityClinics[0].id : cityClinics.some((c) => c.id === pickedClinicId) ? pickedClinicId : undefined;

  const { dates, slotsFor, firstOpenDate } = useSlotPicker({ doctor, mode, clinicId: mode === 'offline' ? clinicId : undefined, appointments });
  const [pickedDate, setDate] = useState<string>();
  const [pickedTime, setTime] = useState<string>();
  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : firstOpenDate;
  const slots = slotsFor(date);
  // A time only counts while it is still an available slot for the current doctor/mode/clinic/date.
  const time = slots.some((s) => s.time === pickedTime && s.available) ? pickedTime : undefined;

  // patient
  const [patientId, setPatientId] = useState<string | undefined>(family[0]?.id);
  const [adding, setAdding] = useState(false);
  const [newPatient, setNewPatient] = useState<{ name: string; age: string; gender: Patient['gender']; relation: Patient['relation'] }>({ name: '', age: '', gender: 'female', relation: 'self' });
  const [concern, setConcern] = useState('');
  const patient = family.find((p) => p.id === patientId);

  const [method, setMethod] = useState<PaymentMethodId>();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string>();

  if (!doctor) {
    return (
      <Screen>
        <Header title={t('bookNow')} />
        <EmptyState icon="doctor" title="Doctor not found" />
      </Screen>
    );
  }

  const fee = mode ? doctor.fees[mode] : 0;
  const locationReady = mode === 'online' || (mode === 'offline' && !!clinicId);
  const ready = !!(mode && locationReady && date && time && patient && method);

  const savePatient = () => {
    const age = parseInt(newPatient.age, 10);
    if (newPatient.name.trim().length < 2 || !(age > 0 && age < 120)) {
      showMessage('Please enter a valid name and age');
      return;
    }
    const id = saveFamilyMember({ name: newPatient.name.trim(), age, gender: newPatient.gender, relation: newPatient.relation, phone: user?.phone });
    setPatientId(id);
    setAdding(false);
    setNewPatient({ name: '', age: '', gender: 'female', relation: 'other' });
  };

  const commit = (txnId?: string) => {
    if (!mode || !date || !time || !patient || !method) return;
    const res = bookAppointment(
      { doctorId: doctor.id, mode, cityId: mode === 'offline' ? cityId : undefined, clinicId: mode === 'offline' ? clinicId : undefined, date, time, patient, concern: concern.trim() || undefined, fee },
      { method, txnId },
    );
    setPaying(false);
    if (!res.ok) {
      setError(txnId ? `${res.error} Your payment will be refunded automatically.` : res.error);
      setTime(undefined);
      return;
    }
    router.replace({ pathname: '/appointment/[id]', params: { id: res.appointment.id, new: '1' } });
  };

  const onConfirm = () =>
    requireAuth(() => {
      setError(undefined);
      if (!method || !date || !time || !patient) return;
      // Re-check before taking money. (Backend: hold the slot for ~10 min while payment completes.)
      const check = validateBooking({ appointments, doctorId: doctor.id, date, time, patient });
      if (!check.ok) {
        setError(bookingErrorMessage[check.reason]);
        return;
      }
      if (isOfflineMethod(method)) commit();
      else setPaying(true);
    });

  return (
    <Screen
      footer={
        <View style={{ gap: spacing.sm }}>
          {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <View>
              <Text style={[font.small, { color: colors.textMuted }]}>{t('fee')}</Text>
              <Text style={font.h2}>{fee ? rupees(fee) : '—'}</Text>
            </View>
            <Button
              title={method && isOfflineMethod(method) ? t('confirm') : `${t('confirm')} & pay`}
              icon="calendar-check"
              onPress={onConfirm}
              disabled={!ready}
              style={{ minWidth: 190 }}
            />
          </Row>
        </View>
      }
    >
      <Header title={t('bookNow')} />

      <Card>
        <Row>
          <Avatar label={initials(doctor.name)} size={52} />
          <View style={{ flex: 1 }}>
            <Text style={font.bodyStrong}>{doctor.name}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>{doctor.specialization}</Text>
          </View>
        </Row>
      </Card>

      <Step n={1} title={t('selectMode')} done={!!mode}>
        <Row gap={spacing.md}>
          {(['online', 'offline'] as const).map((m) => {
            const enabled = modes.includes(m);
            const selected = mode === m;
            return (
              <Pressable
                key={m}
                disabled={!enabled}
                onPress={() => setMode(m)}
                style={{ flex: 1, padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primaryLight : colors.surface, opacity: enabled ? 1 : 0.45, gap: 4 }}
              >
                <Icon name={m === 'online' ? 'video-outline' : 'hospital-building'} size={24} color={colors.primary} />
                <Text style={font.bodyStrong}>{t(m)}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{enabled ? rupees(doctor.fees[m]) : t('unavailable')}</Text>
              </Pressable>
            );
          })}
        </Row>
      </Step>

      {mode === 'offline' ? (
        <Step n={2} title={t('selectClinic')} done={!!clinicId}>
          <Row style={{ flexWrap: 'wrap' }}>
            {doctorCities.map((c) => (
              <Chip key={c.id} label={c.name} icon="map-marker-outline" selected={cityId === c.id} onPress={() => setCityId(c.id)} />
            ))}
          </Row>
          {cityClinics.map((c) => {
            const selected = clinicId === c.id;
            return (
              <Pressable key={c.id} onPress={() => setClinicId(c.id)} style={{ padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? colors.primary : colors.border, backgroundColor: colors.surface }}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <Icon name={selected ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={selected ? colors.primary : colors.textFaint} />
                  <View style={{ flex: 1 }}>
                    <Text style={font.bodyStrong}>{c.name}</Text>
                    <Text style={[font.small, { color: colors.textMuted }]}>{c.address}</Text>
                  </View>
                </Row>
              </Pressable>
            );
          })}
        </Step>
      ) : null}

      {mode && locationReady ? (
        <Step n={mode === 'offline' ? 3 : 2} title={t('selectSlot')} done={!!time}>
          {dates.length ? (
            <>
              <DateStrip dates={dates} value={date} onChange={setDate} />
              <SlotGrid slots={slots} value={time} onChange={setTime} />
            </>
          ) : (
            <Notice tone="warning" text="No dates available in the next 2 weeks. Please try another clinic or consultation type." />
          )}
        </Step>
      ) : null}

      {time ? (
        <Step n={mode === 'offline' ? 4 : 3} title={t('patientDetails')} done={!!patient}>
          {!user ? (
            <Notice icon="account-lock-outline" text="Log in to choose a patient profile and confirm your booking." />
          ) : null}
          <Row style={{ flexWrap: 'wrap' }}>
            {family.map((p) => (
              <Chip key={p.id} label={`${p.name} (${p.relation})`} icon="account-outline" selected={patientId === p.id} onPress={() => setPatientId(p.id)} />
            ))}
            <Chip label="Add patient" icon="plus" selected={adding} onPress={() => setAdding(!adding)} />
          </Row>
          {adding ? (
            <Card style={{ gap: spacing.md }}>
              <Input label={t('fullName')} value={newPatient.name} onChangeText={(v) => setNewPatient((p) => ({ ...p, name: v }))} />
              <Input label="Age" keyboardType="number-pad" maxLength={3} value={newPatient.age} onChangeText={(v) => setNewPatient((p) => ({ ...p, age: v.replace(/\D/g, '') }))} />
              <Row style={{ flexWrap: 'wrap' }}>
                {(['male', 'female', 'other'] as const).map((g) => (
                  <Chip key={g} label={g} selected={newPatient.gender === g} onPress={() => setNewPatient((p) => ({ ...p, gender: g }))} />
                ))}
              </Row>
              <Row style={{ flexWrap: 'wrap' }}>
                {(['self', 'spouse', 'child', 'parent', 'other'] as const).map((r) => (
                  <Chip key={r} label={r} selected={newPatient.relation === r} onPress={() => setNewPatient((p) => ({ ...p, relation: r }))} />
                ))}
              </Row>
              <Button title={t('save')} size="sm" onPress={() => requireAuth(savePatient)} />
            </Card>
          ) : null}
          <Input label="Health concern (optional, confidential)" placeholder="Briefly describe your symptoms" value={concern} onChangeText={setConcern} multiline style={{}} inputStyle={{ minHeight: 70, textAlignVertical: 'top' }} />
        </Step>
      ) : null}

      {patient && time ? (
        <Step n={mode === 'offline' ? 5 : 4} title={t('paymentMethod')} done={!!method}>
          <PaymentMethodList scope="appointment" value={method} onChange={(m) => setMethod(mode === 'online' && isOfflineMethod(m) ? undefined : m)} />
          {mode === 'online' ? <Notice text="Online consultations must be prepaid. Pay-at-clinic options apply to in-clinic visits only." /> : null}
        </Step>
      ) : null}

      {ready && date && time ? (
        <Card style={{ gap: spacing.sm }}>
          <Text style={font.h3}>{t('reviewAndPay')}</Text>
          <KeyValue k="Doctor" v={doctor.name} />
          <KeyValue k="Type" v={mode === 'online' ? 'Online consultation' : 'In-clinic visit'} />
          {mode === 'offline' ? <KeyValue k="Clinic" v={clinics.find((c) => c.id === clinicId)?.name ?? ''} /> : null}
          <KeyValue k="Date & time" v={`${formatDate(date)}, ${formatTime(time)}`} />
          <KeyValue k="Patient" v={patient?.name ?? ''} />
          <KeyValue k={t('fee')} v={rupees(fee)} strong />
        </Card>
      ) : null}

      {method ? (
        <PaymentSheet
          visible={paying}
          amount={fee}
          method={method}
          onClose={() => setPaying(false)}
          onSuccess={(txnId) => commit(txnId)}
          onFailure={() => recordFailedPayment('appointment', fee, method)}
        />
      ) : null}
    </Screen>
  );
}
