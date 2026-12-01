import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useNames } from '@/components/admin';
import { Columns, confirmAction, goBack, showMessage, StatCard } from '@/components/common';
import { DoctorForm } from '@/components/DoctorForm';
import { Avatar, Badge, Button, Card, EmptyState, Header, KeyValue, ListItem, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { doctorPhoto } from '@/data/images';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { dayShort, formatDate, formatTime, initials, rupees, toISODate } from '@urja/shared/format';
import { payoutFor } from '@urja/shared/payouts';
import type { Doctor } from '@urja/shared/types';

const blankDoctor = (): Doctor => ({
  id: `d-${Date.now().toString(36)}`,
  name: '',
  qualification: '',
  experienceYears: 0,
  specialization: 'General Ayurveda',
  languages: ['English', 'Marathi', 'Hindi'],
  about: '',
  rating: 0,
  reviewCount: 0,
  fees: { online: 500, offline: 600 },
  onlineAvailable: true,
  offlineAvailable: true,
  schedules: [],
  slotMinutes: 20,
});

function NewDoctor() {
  const { addDoctor } = useAdmin();
  const [initial] = useState(() => ({ doctor: blankDoctor(), account: { phone: '', email: '', registrationNo: '' } }));
  return (
    <Screen>
      <Header title="Add doctor" subtitle="Creates their Doctor Panel account" />
      <Notice icon="information-outline" text="The doctor gets an SMS invite to sign in with this mobile number. They appear to patients once you have verified their registration and they have set their clinic timings or online hours." />
      <DoctorForm
        initial={initial}
        submitLabel="Create account"
        onCancel={() => goBack('/doctors')}
        onSubmit={(v) => {
          const r = addDoctor(v.doctor, v.account);
          if (!r.ok) return r.error;
          router.replace(`/doctor/${v.doctor.id}`);
        }}
      />
    </Screen>
  );
}

export default function DoctorDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (id === 'new') return <NewDoctor />;
  return <ExistingDoctor id={id} />;
}

function ExistingDoctor({ id }: { id: string }) {
  const s = useAdmin();
  const names = useNames();
  const [editing, setEditing] = useState(false);
  const [now] = useState(() => new Date());
  const today = toISODate(now);
  const d = s.doctors.find((x) => x.id === id);
  const acc = s.accounts.find((x) => x.doctorId === id);

  if (!d || !acc) {
    return (
      <Screen>
        <Header title="Doctor" />
        <EmptyState icon="doctor" title="Doctor not found" action="All doctors" onAction={() => router.replace('/doctors')} />
      </Screen>
    );
  }

  if (editing) {
    return (
      <Screen>
        <Header title={`Edit ${d.name}`} />
        <Notice tone="info" text="Edits made here go live immediately. Fee changes apply to new bookings only." />
        <DoctorForm
          initial={{ doctor: d, account: { phone: acc.phone, email: acc.email, registrationNo: acc.registrationNo } }}
          submitLabel="Save changes"
          onCancel={() => setEditing(false)}
          onSubmit={(v) => {
            if (s.accounts.some((a) => a.doctorId !== id && a.phone === v.account.phone)) return 'Another doctor already uses this mobile number.';
            s.updateDoctor(v.doctor, v.account);
            setEditing(false);
          }}
        />
      </Screen>
    );
  }

  const mine = s.appointments.filter((a) => a.doctorId === id);
  const upcoming = mine.filter((a) => a.status === 'confirmed' && a.date >= today).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const since = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
  const last30 = mine.filter((a) => a.date >= since && a.date <= today);
  const completed = last30.filter((a) => a.status === 'completed').length;
  const noShows = last30.filter((a) => a.status === 'no_show').length;
  const owed = payoutFor(s.appointments, id, since, today);
  const reviews = s.doctorReviews.filter((r) => r.doctorId === id && !r.hidden);
  const leaves = (d.leaves ?? []).filter((l) => l.to >= today);

  const suspend = () =>
    confirmAction(
      `Suspend ${d.name}?`,
      `They can't sign in and patients can't book them.${upcoming.length ? ` Their ${upcoming.length} upcoming booking(s) are NOT cancelled automatically: they'll be listed under Appointments → Needs attention for you to reschedule or cancel.` : ''}`,
      'Suspend',
      () => s.setDoctorStatus(id, 'suspended'),
      true,
    );

  return (
    <Screen>
      <Header title={d.name} subtitle={d.specialization} right={<Badge label={acc.status.toUpperCase()} tone={acc.status === 'suspended' ? 'danger' : acc.status === 'invited' ? 'info' : 'success'} />} />
      {!acc.verified ? (
        <Notice tone="warning" icon="card-account-details-outline" text={`Registration ${acc.registrationNo} has not been checked. Verify it with the state Ayurveda council before patients can book.`} />
      ) : null}
      {acc.status === 'invited' ? <Notice tone="info" text={`Invite sent to +91 ${acc.phone}. Waiting for the doctor's first sign-in.`} /> : null}
      {!d.schedules.length && !d.onlineSchedule ? <Notice tone="info" text="No clinic timings or online hours yet, so patients can't book. The doctor sets these in the Doctor Panel." /> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <StatCard icon="calendar-arrow-right" label="Upcoming bookings" value={String(upcoming.length)} />
        <StatCard icon="check-circle-outline" label="Completed, 30 days" value={String(completed)} hint={noShows ? `${noShows} no-show(s)` : undefined} tint={colors.successLight} color={colors.success} />
        <StatCard icon="star-outline" label="Rating" value={d.reviewCount ? d.rating.toFixed(1) : '—'} hint={`${d.reviewCount} reviews`} tint={colors.accentLight} color={colors.accent} />
        <StatCard icon="bank-outline" label="Payable, 30 days" value={rupees(owed.net)} hint={`after ${rupees(owed.fee)} platform fee`} tint={colors.infoLight} color={colors.info} />
      </View>

      <Columns>
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Profile" action="Edit" onAction={() => setEditing(true)} />
          <Card style={{ gap: spacing.sm }}>
            <Row gap={spacing.md}>
              <Avatar label={initials(d.name)} size={52} source={doctorPhoto(d.id)} />
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>{d.name}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{d.qualification} · {d.experienceYears} yrs</Text>
              </View>
            </Row>
            <Text style={[font.body, { color: colors.textMuted }]}>{d.about || 'No introduction yet.'}</Text>
            <KeyValue k="Languages" v={d.languages.join(', ')} />
            {d.onlineAvailable ? <KeyValue k="Online fee" v={rupees(d.fees.online)} /> : null}
            {d.offlineAvailable ? <KeyValue k="Clinic fee" v={rupees(d.fees.offline)} /> : null}
          </Card>

          <SectionHeader title="Account" />
          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="Mobile" v={`+91 ${acc.phone}`} />
            <KeyValue k="Email" v={acc.email} />
            <KeyValue k="Registration" v={`${acc.registrationNo}${acc.verified ? ' ✓' : ''}`} />
            <KeyValue k="Joined" v={formatDate(acc.joinedOn)} />
            <KeyValue k="Payout bank" v={acc.bank ? `${acc.bank.name} ••${acc.bank.accountLast4}` : 'Not added'} />
            <Row style={{ flexWrap: 'wrap', marginTop: spacing.sm }}>
              {!acc.verified ? <Button title="Mark verified" icon="check-decagram" size="sm" onPress={() => confirmAction('Mark registration verified?', `Confirm you have checked ${acc.registrationNo} with the council.`, 'Verified', () => s.verifyDoctor(id))} /> : null}
              {acc.status === 'suspended' ? (
                <Button title="Re-activate" size="sm" icon="account-check-outline" onPress={() => s.setDoctorStatus(id, 'active')} />
              ) : (
                <Button title="Suspend" size="sm" variant="danger" icon="account-cancel-outline" onPress={suspend} />
              )}
              {acc.status === 'invited' ? <Button title="Resend invite" size="sm" variant="secondary" onPress={() => showMessage('Invite re-sent', `SMS sent to +91 ${acc.phone}.`)} /> : null}
            </Row>
          </Card>
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Timings" />
          <Card style={{ gap: spacing.sm }}>
            {d.schedules.map((sc) => (
              <View key={sc.clinicId} style={{ gap: 2 }}>
                <Text style={font.bodyStrong}>{names.clinic(sc.clinicId)}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>
                  {sc.visitingDays.map(dayShort).join(', ')} · {[sc.morning && `${formatTime(sc.morning.start)}–${formatTime(sc.morning.end)}`, sc.evening && `${formatTime(sc.evening.start)}–${formatTime(sc.evening.end)}`].filter(Boolean).join(', ')}
                </Text>
              </View>
            ))}
            {d.onlineSchedule ? (
              <View style={{ gap: 2 }}>
                <Text style={font.bodyStrong}>Online</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>
                  {d.onlineSchedule.days.map(dayShort).join(', ')} · {formatTime(d.onlineSchedule.start)}–{formatTime(d.onlineSchedule.end)}
                </Text>
              </View>
            ) : null}
            {leaves.map((l) => (
              <Text key={l.id} style={[font.small, { color: colors.warning }]}>
                On leave {formatDate(l.from)}{l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}
              </Text>
            ))}
            <Text style={[font.tiny, { color: colors.textFaint }]}>{d.slotMinutes}-minute slots. Managed by the doctor.</Text>
          </Card>

          <SectionHeader title="Next bookings" action={upcoming.length ? 'All' : undefined} onAction={() => router.push('/appointments')} />
          <Card padded={false}>
            {upcoming.slice(0, 5).map((a) => (
              <ListItem key={a.id} title={a.patient.name} subtitle={`${a.date === today ? 'Today' : formatDate(a.date)}, ${formatTime(a.time)} · ${a.mode === 'online' ? 'Online' : names.clinic(a.clinicId)}`} onPress={() => router.push(`/appointment/${a.id}`)} />
            ))}
            {!upcoming.length ? <Text style={[font.body, { color: colors.textMuted, padding: spacing.lg }]}>No upcoming bookings.</Text> : null}
          </Card>

          <SectionHeader title="Recent reviews" action="Moderate" onAction={() => router.push('/reviews')} />
          {reviews.slice(0, 3).map((r) => (
            <Card key={r.id} style={{ gap: 4 }}>
              <Text style={font.bodyStrong}>{'★'.repeat(r.rating)} · {r.patientName}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{r.comment}</Text>
            </Card>
          ))}
        </View>
      </Columns>
      <Button title="Back to doctors" variant="ghost" onPress={() => goBack('/doctors')} />
    </Screen>
  );
}
