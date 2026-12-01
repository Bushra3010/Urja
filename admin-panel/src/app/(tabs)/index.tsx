import { router } from 'expo-router';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useNames } from '@/components/admin';
import { appointmentStatus, Bars, Columns, DataTable, StatCard } from '@/components/common';
import { Badge, Card, Icon, Row, Screen, SectionHeader } from '@/components/ui';
import { allStranded, countsAsSale, lastNDays, looksFlagged, lowStock, payoutsDue, salesByDay, suspendedWithBookings } from '@/services/metrics';
import { brandImages } from '@/data/images';
import { useAdmin } from '@/store/AdminStore';
import { colors, ff, font, gradients, radius, spacing } from '@/theme';
import { formatDate, formatTime, rupees, toISODate } from '@urja/shared/format';
import type { Appointment } from '@urja/shared/types';

type Todo = { key: string; icon: string; text: string; tone: 'danger' | 'warning' | 'info'; go: () => void };

export default function Dashboard() {
  const s = useAdmin();
  const names = useNames();
  const [now] = useState(() => new Date());
  const today = toISODate(now);

  const todays = s.appointments.filter((a) => a.date === today && a.status !== 'cancelled');
  const ordersToday = s.orders.filter((o) => toISODate(new Date(o.createdAt)) === today && countsAsSale(o));
  const days = lastNDays(now, 14);
  const sales = salesByDay(s.orders, s.appointments, days);
  const total30 = salesByDay(s.orders, s.appointments, lastNDays(now, 30)).reduce((x, d) => x + d.store + d.consults, 0);
  const openTickets = s.tickets.filter((t) => t.status === 'open');

  const toConfirm = s.orders.filter((o) => o.status === 'placed');
  const toShip = s.orders.filter((o) => o.status === 'confirmed');
  const returns = s.orders.filter((o) => o.status === 'return_requested');
  const refunds = s.refunds.filter((r) => r.status === 'pending');
  const changes = s.changeRequests.filter((r) => r.status === 'pending');
  const unverified = s.accounts.filter((a) => !a.verified);
  const stranded = allStranded(s.doctors, s.appointments, now);
  const orphaned = suspendedWithBookings(s.accounts, s.appointments, now);
  const flagged = s.doctorReviews.filter((r) => !r.hidden && looksFlagged(r.comment, r.rating)).length + s.products.flatMap((p) => p.reviews).filter((r) => !r.hidden && looksFlagged(r.comment, r.rating)).length;
  const low = lowStock(s.products);
  const urgent = openTickets.filter((t) => t.priority === 'high');

  const todos: Todo[] = [
    ...(orphaned.length ? [{ key: 'orph', icon: 'account-cancel-outline', tone: 'danger' as const, text: `${orphaned.length} upcoming booking(s) with a suspended doctor — reschedule or cancel`, go: () => router.push({ pathname: '/appointments', params: { view: 'attention' } }) }] : []),
    ...(stranded.length ? [{ key: 'str', icon: 'calendar-alert', tone: 'warning' as const, text: `${stranded.length} booking(s) fall outside the doctor's timings or leave`, go: () => router.push({ pathname: '/appointments', params: { view: 'attention' } }) }] : []),
    ...(urgent.length ? [{ key: 'tk', icon: 'lifebuoy', tone: 'danger' as const, text: `${urgent.length} high-priority support ticket(s)`, go: () => router.push('/support') }] : []),
    ...(toConfirm.length ? [{ key: 'oc', icon: 'package-variant', tone: 'warning' as const, text: `${toConfirm.length} new order(s) to confirm`, go: () => router.push({ pathname: '/orders', params: { view: 'placed' } }) }] : []),
    ...(toShip.length ? [{ key: 'os', icon: 'truck-outline', tone: 'info' as const, text: `${toShip.length} order(s) ready to dispatch`, go: () => router.push({ pathname: '/orders', params: { view: 'confirmed' } }) }] : []),
    ...(returns.length ? [{ key: 'ret', icon: 'keyboard-return', tone: 'warning' as const, text: `${returns.length} return request(s)`, go: () => router.push({ pathname: '/orders', params: { view: 'return_requested' } }) }] : []),
    ...(refunds.length ? [{ key: 'rf', icon: 'cash-refund', tone: 'warning' as const, text: `${refunds.length} refund(s) to process · ${rupees(refunds.reduce((x, r) => x + r.amount, 0))}`, go: () => router.push({ pathname: '/payments', params: { view: 'refunds' } }) }] : []),
    ...(payoutsDue(s.payouts, now) ? [{ key: 'po', icon: 'bank-transfer-out', tone: 'info' as const, text: "Last week's doctor payouts haven't been created", go: () => router.push({ pathname: '/payments', params: { view: 'payouts' } }) }] : []),
    ...(changes.length ? [{ key: 'cr', icon: 'account-edit-outline', tone: 'info' as const, text: `${changes.length} doctor profile change(s) awaiting approval`, go: () => router.push({ pathname: '/doctors', params: { view: 'requests' } }) }] : []),
    ...(unverified.length ? [{ key: 'uv', icon: 'card-account-details-outline', tone: 'info' as const, text: `${unverified.length} doctor(s) waiting for credential checks`, go: () => router.push('/doctors') }] : []),
    ...(flagged ? [{ key: 'rv', icon: 'flag-outline', tone: 'warning' as const, text: `${flagged} review(s) flagged for moderation`, go: () => router.push('/reviews') }] : []),
    ...(low.length ? [{ key: 'ls', icon: 'archive-alert-outline', tone: 'warning' as const, text: `${low.length} product(s) low or out of stock`, go: () => router.push({ pathname: '/products', params: { view: 'low' } }) }] : []),
  ];

  const upcomingToday = todays.filter((a) => a.status === 'confirmed').sort((a, b) => a.time.localeCompare(b.time));

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={[font.small, { color: colors.textMuted }]}>नमस्कार · {formatDate(today)}</Text>
          <Text style={styles.name} numberOfLines={1}>{s.user?.name ?? 'Admin'}</Text>
        </View>
        <Image source={brandImages.logoSmall} style={styles.logo} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
      </Row>

      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[font.small, { color: 'rgba(255,255,255,0.85)' }]}>Sales, last 30 days</Text>
          <Text style={styles.heroTitle}>{rupees(total30)}</Text>
          <Text style={[font.small, { color: 'rgba(255,255,255,0.9)' }]}>
            {todays.length} appointments · {ordersToday.length} orders today
          </Text>
          <Pressable onPress={() => router.push('/payments')} style={styles.heroBtn} accessibilityRole="button">
            <Text style={[font.smallStrong, { color: '#fff' }]}>View payments</Text>
            <Icon name="arrow-right" size={16} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.heroIcon}>
          <Icon name="chart-line" size={60} color="rgba(255,255,255,0.9)" />
        </View>
      </LinearGradient>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <StatCard icon="calendar-today" label="Appointments today" value={String(todays.length)} hint={`${todays.filter((a) => a.status === 'completed').length} completed`} onPress={() => router.push('/appointments')} />
        <StatCard icon="package-variant" label="Orders today" value={String(ordersToday.length)} hint={rupees(ordersToday.reduce((x, o) => x + o.total, 0))} tint={colors.accentLight} color={colors.accent} onPress={() => router.push('/orders')} />
        <StatCard icon="chart-line" label="Sales, last 30 days" value={rupees(total30)} hint="Store + consultations" tint={colors.successLight} color={colors.success} />
        <StatCard icon="lifebuoy" label="Open tickets" value={String(openTickets.length)} hint={urgent.length ? `${urgent.length} high priority` : 'None urgent'} tint={colors.infoLight} color={colors.info} onPress={() => router.push('/support')} />
      </View>

      <Columns ratio={[1.2, 1]}>
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Needs attention" />
          <Card padded={false}>
            {todos.length ? (
              todos.map((t, i) => (
                <Pressable key={t.key} onPress={t.go} style={({ pressed }) => [{ padding: spacing.md, borderTopWidth: i ? 1 : 0, borderColor: colors.border }, pressed && { backgroundColor: colors.surfaceMuted }]}>
                  <Row gap={spacing.md}>
                    <Icon name={t.icon} size={22} color={t.tone === 'danger' ? colors.danger : t.tone === 'warning' ? colors.warning : colors.info} />
                    <Text style={[font.body, { flex: 1 }]}>{t.text}</Text>
                    <Icon name="chevron-right" size={20} color={colors.textFaint} />
                  </Row>
                </Pressable>
              ))
            ) : (
              <Text style={[font.body, { color: colors.textMuted, padding: spacing.lg }]}>All clear. Nothing is waiting on you.</Text>
            )}
          </Card>
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Sales, last 14 days" />
          <Card style={{ gap: spacing.sm }}>
            <Text style={font.h2}>{rupees(sales.reduce((x, d) => x + d.store + d.consults, 0))}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>
              Store {rupees(sales.reduce((x, d) => x + d.store, 0))} · Consultations {rupees(sales.reduce((x, d) => x + d.consults, 0))}
            </Text>
            <Bars data={sales.map((d) => ({ label: formatDate(d.date).replace(/^\w+, /, ''), value: d.store + d.consults }))} format={rupees} />
            <Text style={[font.tiny, { color: colors.textFaint }]}>Excludes cancelled and refunded orders. Consultations count when completed and paid.</Text>
          </Card>
        </View>
      </Columns>

      <SectionHeader title="Still to come today" action="All appointments" onAction={() => router.push('/appointments')} />
      <DataTable<Appointment>
        rows={upcomingToday}
        rowKey={(a) => a.id}
        limit={8}
        empty="No more appointments today."
        onRowPress={(a) => router.push(`/appointment/${a.id}`)}
        columns={[
          { key: 'time', title: 'Time', flex: 0.6, render: (a) => formatTime(a.time) },
          { key: 'patient', title: 'Patient', flex: 1.2, render: (a) => a.patient.name },
          { key: 'doctor', title: 'Doctor', flex: 1.4, render: (a) => names.doctor(a.doctorId) },
          { key: 'where', title: 'Where', flex: 1.2, render: (a) => (a.mode === 'online' ? 'Online' : names.clinic(a.clinicId)) },
          { key: 'status', title: 'Status', flex: 0.8, render: (a) => <Badge label={appointmentStatus(a).label} tone={appointmentStatus(a).tone} />, wideOnly: true },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 24, fontWeight: '800', fontFamily: ff('800'), color: colors.text, letterSpacing: -0.3 },
  logo: { width: 110, height: 54 },
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden' },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '800', fontFamily: ff('800') },
  heroBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.accent, paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill, marginTop: spacing.sm },
  heroIcon: { width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
});
