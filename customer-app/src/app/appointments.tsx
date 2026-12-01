import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { confirmAction, DoctorAvatar, useRequireAuth } from '@/components/domain';
import { EmptyState, Header, Icon, Row, Screen } from '@/components/ui';
import { clinics, doctors } from '@/data/catalog';
import { useT } from '@/i18n';
import { paymentLabel } from '@/services/payments';
import { isUpcoming } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, radius, spacing } from '@/theme';
import type { Appointment } from '@/types';
import { formatTime, fromISODate } from '@/utils/format';

type Tab = 'upcoming' | 'past' | 'cancelled';

export default function Appointments() {
  const t = useT();
  const { appointments, user } = useApp();
  const requireAuth = useRequireAuth();
  const [tab, setTab] = useState<Tab>('upcoming');

  const header = <Header title={t('myAppointments')} right={<Icon name="cog-outline" size={24} />} />;

  if (!user) {
    return (
      <Screen>
        {header}
        <EmptyState icon="calendar-lock" title={t('loginRequired')} body="Log in to view and manage your appointments." action={t('login')} onAction={() => requireAuth(() => {})} />
      </Screen>
    );
  }

  const sorted = [...appointments].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const list =
    tab === 'upcoming'
      ? sorted.filter((a) => isUpcoming(a))
      : tab === 'cancelled'
        ? sorted.filter((a) => a.status === 'cancelled').reverse()
        : sorted.filter((a) => a.status !== 'cancelled' && !isUpcoming(a)).reverse();

  return (
    <Screen>
      {header}
      <Row gap={spacing.sm}>
        {(['upcoming', 'past', 'cancelled'] as Tab[]).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabActive]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
            <Text style={[font.smallStrong, { color: tab === k ? '#fff' : colors.text }]}>{t(k)}</Text>
          </Pressable>
        ))}
      </Row>
      {list.length ? (
        list.map((a) => <AppointmentTile key={a.id} a={a} />)
      ) : (
        <EmptyState icon="calendar-blank-outline" title={t('noAppointments')} body="Find a doctor and book an online or in-clinic consultation." action={t('bookNow')} onAction={() => router.push('/doctors')} />
      )}
    </Screen>
  );
}

const statusMeta: Record<Appointment['status'], { label: string; fg: string; bg: string; icon: string }> = {
  confirmed: { label: 'Upcoming', fg: colors.success, bg: colors.successLight, icon: 'check-circle' },
  completed: { label: 'Completed', fg: colors.textMuted, bg: colors.surfaceMuted, icon: 'check-all' },
  cancelled: { label: 'Cancelled', fg: colors.danger, bg: colors.dangerLight, icon: 'close-circle' },
  no_show: { label: 'Missed', fg: colors.warning, bg: colors.warningLight, icon: 'alert-circle' },
};

function AppointmentTile({ a }: { a: Appointment }) {
  const t = useT();
  const { cancelAppointment } = useApp();
  const doctor = doctors.find((d) => d.id === a.doctorId);
  const clinic = clinics.find((c) => c.id === a.clinicId);
  const upcoming = isUpcoming(a);
  const meta = statusMeta[a.status];
  const d = fromISODate(a.date);
  const when = `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} • ${formatTime(a.time)}`;

  const cancel = () =>
    confirmAction(
      t('cancelAppointment'),
      a.paymentStatus === 'paid' ? `₹${a.fee} will be refunded to ${paymentLabel(a.paymentMethod)} within 5–7 working days.` : 'Are you sure you want to cancel?',
      t('cancelAppointment'),
      () => cancelAppointment(a.id),
    );

  return (
    <Pressable onPress={() => router.push(`/appointment/${a.id}`)} style={styles.card}>
      <View style={[styles.status, { backgroundColor: meta.bg }]}>
        <Icon name={meta.icon} size={14} color={meta.fg} />
        <Text style={[font.tiny, { color: meta.fg }]}>{meta.label}</Text>
      </View>
      <Text style={styles.when}>{when}</Text>
      <Row gap={spacing.md}>
        {doctor ? <DoctorAvatar doctor={doctor} size={48} /> : null}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={font.bodyStrong}>{doctor?.name}</Text>
          <View style={styles.mode}>
            <Icon name={a.mode === 'online' ? 'video-outline' : 'hospital-building'} size={16} color={colors.info} />
            <Text style={[font.small, { color: colors.text }]} numberOfLines={1}>
              {a.mode === 'online' ? 'Video Consultation' : `Clinic Visit${clinic ? ` · ${clinic.name.split(',')[1]?.trim() ?? ''}` : ''}`}
            </Text>
          </View>
        </View>
      </Row>
      {upcoming ? (
        <Row gap={spacing.md}>
          <Pressable
            onPress={() => router.push({ pathname: '/appointment/[id]', params: { id: a.id, reschedule: '1' } })}
            style={[styles.action, { borderColor: colors.primary }]}
            accessibilityRole="button"
          >
            <Text style={[font.bodyStrong, { color: colors.primary }]}>{t('reschedule')}</Text>
          </Pressable>
          <Pressable onPress={cancel} style={[styles.action, { borderColor: colors.danger }]} accessibilityRole="button">
            <Text style={[font.bodyStrong, { color: colors.danger }]}>{t('cancel')}</Text>
          </Pressable>
        </Row>
      ) : (
        <View style={styles.details}>
          <Text style={[font.smallStrong, { color: colors.primary }]}>View Details →</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: '#EEEFED', boxShadow: '0 4px 14px rgba(20, 22, 24, 0.05)' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill },
  when: { fontSize: 16, fontWeight: '800', fontFamily: ff('800'), color: colors.text },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.surfaceMuted, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm },
  action: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1.5 },
  details: { alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
});
