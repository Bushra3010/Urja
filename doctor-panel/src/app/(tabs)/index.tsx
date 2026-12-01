import { router } from 'expo-router';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { AppointmentRow, clinicName, Columns, ModeBadge, StatCard } from '@/components/common';
import { Avatar, Badge, Button, Card, EmptyState, Icon, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { doctorPhoto } from '@/data/images';
import { useT } from '@/i18n';
import { PLATFORM_FEE } from '@/services/seed';
import { paidAtClinic } from '@urja/shared/payouts';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, ff, font, gradients, radius, spacing } from '@/theme';
import { formatDate, formatTime, initials, rupees, toISODate } from '@urja/shared/format';
import { isUpcoming, strandedAppointments } from '@urja/shared/scheduling';

export default function Dashboard() {
  const t = useT();
  const me = useMe();
  const { appointments, notifications, availableNow, setAvailableNow, changeRequests, reports, patients } = useDoctor();
  const [now] = useState(() => new Date());
  const today = toISODate(now);
  const hour = now.getHours();
  const greeting = hour < 12 ? t('goodMorning') : hour < 17 ? t('goodAfternoon') : t('goodEvening');

  const todays = appointments.filter((a) => a.date === today && a.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time));
  const done = todays.filter((a) => a.status === 'completed').length;
  const waiting = todays.filter((a) => a.status === 'confirmed' && a.checkedInAt);
  const queue = appointments
    .filter((a) => a.status === 'confirmed' && (isUpcoming(a, now) || a.checkedInAt))
    .sort((a, b) => (a.checkedInAt && !b.checkedInAt ? -1 : !a.checkedInAt && b.checkedInAt ? 1 : `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)));
  const next = queue[0];
  const since = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
  const monthEarn = appointments
    .filter((a) => a.date >= since && a.date <= today && a.status === 'completed' && a.paymentStatus === 'paid')
    // Same rule as the Earnings screen and Admin payouts: URJA keeps its fee on what it collected.
    .reduce((s, a) => s + (paidAtClinic(a) ? a.fee : a.fee * (1 - PLATFORM_FEE)), 0);
  const unread = notifications.filter((n) => !n.read).length;
  const stranded = strandedAppointments(me, appointments, now);
  const pending = changeRequests.filter((r) => r.status === 'pending');
  const recentReports = [...reports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

  const week = Array.from({ length: 7 }, (_, i) => toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i + 1)));
  const weekCount = appointments.filter((a) => a.status === 'confirmed' && week.includes(a.date)).length;

  const nextAction = next
    ? next.mode === 'online'
      ? { title: t('startConsult'), icon: 'video', go: () => router.push(`/consult/${next.id}`) }
      : next.checkedInAt
        ? { title: t('writePrescription'), icon: 'file-document-edit-outline', go: () => router.push({ pathname: '/prescription/new', params: { appointmentId: next.id } }) }
        : { title: 'Open appointment', icon: 'arrow-right', go: () => router.push(`/appointment/${next.id}`) }
    : null;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Avatar label={initials(me.name)} size={52} source={doctorPhoto(me.id)} />
        <View style={{ flex: 1 }}>
          <Text style={[font.small, { color: colors.textMuted }]}>नमस्कार · {greeting}</Text>
          <Text style={styles.name} numberOfLines={1}>{me.name.split(' ').slice(0, 2).join(' ')} 👋</Text>
        </View>
        <Pressable onPress={() => router.push('/notifications')} accessibilityLabel={`Notifications, ${unread} unread`} style={styles.bell}>
          <Icon name="bell-outline" size={26} />
          {unread ? <View style={styles.dot} /> : null}
        </Pressable>
      </Row>

      <Pressable onPress={() => router.push('/appointments')} accessibilityRole="button" accessibilityLabel="Open today's schedule">
        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.85)' }]}>Today · {formatDate(today)}</Text>
            <Text style={styles.heroTitle}>{todays.length} Appointments</Text>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.9)' }]}>
              {done} completed · {waiting.length} waiting
            </Text>
            <View style={styles.heroBtn}>
              <Text style={[font.smallStrong, { color: '#fff' }]}>View schedule</Text>
              <Icon name="arrow-right" size={16} color="#fff" />
            </View>
          </View>
          <View style={styles.heroIcon}>
            <Icon name="stethoscope" size={64} color="rgba(255,255,255,0.9)" />
          </View>
        </LinearGradient>
      </Pressable>

      {me.onlineAvailable ? (
        <Card style={{ paddingVertical: spacing.md }}>
          <Row>
            <Icon name={availableNow ? 'access-point' : 'access-point-off'} size={22} color={availableNow ? colors.success : colors.textFaint} />
            <View style={{ flex: 1 }}>
              <Text style={font.bodyStrong}>{t('availableNow')}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>
                {availableNow ? 'Patients see you as available for online consults.' : 'Hidden from “Available now”. Booked consults are not affected.'}
              </Text>
            </View>
            <Switch value={availableNow} onValueChange={setAvailableNow} trackColor={{ true: colors.primary }} accessibilityLabel={t('availableNow')} />
          </Row>
        </Card>
      ) : null}

      {stranded.length ? (
        <Pressable onPress={() => router.push('/availability')}>
          <Notice tone="warning" icon="calendar-alert" text={`${stranded.length} booked appointment${stranded.length > 1 ? 's fall' : ' falls'} outside your current timings or leave. Tap to review.`} />
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <StatCard icon="calendar-today" label="Booked today" value={String(todays.length)} onPress={() => router.push('/appointments')} />
        <StatCard icon="check-circle-outline" label="Completed today" value={`${done}/${todays.length}`} tint={colors.successLight} color={colors.success} />
        <StatCard icon="account-clock-outline" label={t('waiting')} value={String(waiting.length)} tint={colors.accentLight} color={colors.accent} />
        <StatCard icon="currency-inr" label="Earned, last 30 days" value={rupees(monthEarn)} tint={colors.infoLight} color={colors.info} onPress={() => router.push('/earnings')} />
      </View>

      <Columns>
        <View style={{ gap: spacing.lg }}>
          <SectionHeader title={t('nextPatient')} />
          {next && nextAction ? (
            <Card style={{ gap: spacing.md, borderColor: colors.primary, borderWidth: 1.5 }}>
              <Row gap={spacing.md}>
                <Avatar label={initials(next.patient.name)} size={52} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={font.h3}>{next.patient.name}</Text>
                  <Text style={[font.small, { color: colors.textMuted }]}>
                    {next.patient.age} yrs · {next.patient.gender} · {next.date === today ? 'Today' : formatDate(next.date)} {formatTime(next.time)}
                  </Text>
                  <Row gap={6} style={{ marginTop: 2 }}>
                    <ModeBadge a={next} />
                    {next.checkedInAt ? <Badge label="ARRIVED" tone="gold" /> : null}
                    {next.concern === 'Follow-up' || next.followUpOf ? <Badge label="FOLLOW-UP" tone="neutral" /> : null}
                  </Row>
                </View>
              </Row>
              {next.concern ? <Text style={[font.body, { color: colors.textMuted }]}>“{next.concern}”</Text> : null}
              {next.mode === 'offline' ? <Text style={[font.small, { color: colors.textMuted }]}>{clinicName(next.clinicId)}</Text> : null}
              <Row>
                <Button title={nextAction.title} icon={nextAction.icon} onPress={nextAction.go} style={{ flex: 1 }} />
                <Button title="Record" icon="folder-account-outline" variant="secondary" onPress={() => router.push(`/patient/${next.patient.id}`)} />
              </Row>
            </Card>
          ) : (
            <Card>
              <EmptyState icon="coffee-outline" title="No patients waiting" body="New bookings will appear here." />
            </Card>
          )}

          <SectionHeader title={t('todaysAppointments')} action="Full schedule" onAction={() => router.push('/appointments')} />
          {todays.length ? todays.map((a) => <AppointmentRow key={a.id} a={a} />) : <Text style={[font.body, { color: colors.textMuted }]}>{t('noAppointments')} today.</Text>}
        </View>

        <View style={{ gap: spacing.lg }}>
          <SectionHeader title="This week" />
          <Card style={{ gap: spacing.sm }}>
            <Text style={font.h2}>{weekCount} bookings</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>in the next 7 days</Text>
            <Row gap={4} style={{ alignItems: 'flex-end', height: 60, marginTop: spacing.sm }}>
              {week.map((d) => {
                const c = appointments.filter((a) => a.date === d && a.status === 'confirmed').length;
                return (
                  <View key={d} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View style={{ width: '70%', height: Math.max(4, c * 6), backgroundColor: c ? colors.primary : colors.border, borderRadius: 4 }} />
                    <Text style={[font.tiny, { color: colors.textMuted }]}>{formatDate(d).slice(0, 2)}</Text>
                  </View>
                );
              })}
            </Row>
          </Card>

          <SectionHeader title="Recently shared reports" action={t('tabPatients')} onAction={() => router.push('/patients')} />
          <Card padded={false}>
            {recentReports.map((r, i) => {
              const p = patients.find((x) => x.id === r.patientId);
              return (
                <Pressable key={r.id} onPress={() => router.push(`/patient/${r.patientId}`)} style={{ padding: spacing.md, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
                  <Row>
                    <Icon name={r.kind === 'scan' ? 'radiology-box-outline' : 'test-tube'} size={22} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={font.bodyStrong}>{r.title}</Text>
                      <Text style={[font.small, { color: colors.textMuted }]}>{p?.name} · {formatDate(r.date)}</Text>
                    </View>
                    <Icon name="chevron-right" size={20} color={colors.textFaint} />
                  </Row>
                </Pressable>
              );
            })}
          </Card>

          {pending.length ? <Notice icon="clock-outline" tone="info" text={`${pending.length} profile change${pending.length > 1 ? 's' : ''} awaiting URJA Admin approval.`} /> : null}
        </View>
      </Columns>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 24, fontWeight: '800', fontFamily: ff('800'), color: colors.text, letterSpacing: -0.3 },
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 9, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, borderWidth: 2, borderColor: '#fff' },
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden' },
  heroTitle: { color: '#fff', fontSize: 24, fontWeight: '800', fontFamily: ff('800') },
  heroBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.accent, paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill, marginTop: spacing.sm },
  heroIcon: { width: 104, height: 104, borderRadius: 52, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
});
