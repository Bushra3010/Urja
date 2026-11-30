import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ReasonForm } from '@/components/admin';
import { appointmentStatus, Columns, confirmAction, goBack, orderStatus } from '@/components/common';
import { Badge, Button, Card, EmptyState, Header, KeyValue, ListItem, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatTime, rupees } from '@urja/shared/format';
import { countsAsSale } from '@/services/metrics';

export default function CustomerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useAdmin();
  const [blocking, setBlocking] = useState(false);
  const c = s.customers.find((x) => x.id === id);

  if (!c) {
    return (
      <Screen>
        <Header title="Customer" />
        <EmptyState icon="account-question-outline" title="Customer not found" action="All customers" onAction={() => router.replace('/customers')} />
      </Screen>
    );
  }

  const appts = s.appointments.filter((a) => a.patient.id === id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const orders = s.orders.filter((o) => o.customerId === id);
  const tickets = s.tickets.filter((t) => t.from.kind === 'customer' && t.from.id === id);
  const spent = orders.filter(countsAsSale).reduce((x, o) => x + o.total, 0) + appts.filter((a) => a.status === 'completed' && a.paymentStatus === 'paid').reduce((x, a) => x + a.fee, 0);
  const noShows = appts.filter((a) => a.status === 'no_show').length;

  return (
    <Screen>
      <Header title={c.name} subtitle={c.id} right={<Badge label={c.status.toUpperCase()} tone={c.status === 'blocked' ? 'danger' : 'success'} />} />
      {c.status === 'blocked' ? <Notice tone="danger" icon="account-cancel-outline" text={`Blocked: ${c.blockReason ?? 'no reason recorded'}. They can't book or order; existing bookings are unchanged.`} /> : null}
      <Columns>
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Account" />
          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="Phone" v={`+91 ${c.phone}`} />
            <KeyValue k="Email" v={c.email ?? '—'} />
            <KeyValue k="City" v={c.city ?? '—'} />
            <KeyValue k="Joined" v={formatDate(c.joinedOn)} />
            <KeyValue k="Total spent" v={rupees(spent)} />
            <KeyValue k="No-shows" v={String(noShows)} />
          </Card>
          <Text style={[font.tiny, { color: colors.textFaint }]}>Health records, prescriptions and reports are private between the patient and their doctor and are not shown here.</Text>
          {c.status === 'active' && !blocking ? <Button title="Block customer" variant="danger" icon="account-cancel-outline" onPress={() => setBlocking(true)} /> : null}
          {blocking ? (
            <ReasonForm title={`Block ${c.name}?`} body="They can still sign in to see past records, but can't book or order." presets={['Repeated no-shows', 'Payment fraud / chargebacks', 'Abusive behaviour']} confirmLabel="Block" danger onSubmit={(r) => s.setCustomerStatus(c.id, true, r)} onClose={() => setBlocking(false)} />
          ) : null}
          {c.status === 'blocked' ? <Button title="Unblock" icon="account-check-outline" onPress={() => confirmAction(`Unblock ${c.name}?`, 'They can book and order again.', 'Unblock', () => s.setCustomerStatus(c.id, false))} /> : null}

          {tickets.length ? <SectionHeader title="Support tickets" /> : null}
          {tickets.length ? (
            <Card padded={false}>
              {tickets.map((t) => (
                <ListItem key={t.id} title={t.subject} subtitle={`${t.id} · ${t.status}`} onPress={() => router.push(`/ticket/${t.id}`)} />
              ))}
            </Card>
          ) : null}
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title={`Appointments (${appts.length})`} />
          <Card padded={false}>
            {appts.slice(0, 8).map((a) => (
              <ListItem key={a.id} title={`${formatDate(a.date)}, ${formatTime(a.time)}`} subtitle={`${s.doctors.find((d) => d.id === a.doctorId)?.name} · ${a.mode === 'online' ? 'Online' : 'Clinic'}`} right={<Badge label={appointmentStatus(a).label} tone={appointmentStatus(a).tone} />} onPress={() => router.push(`/appointment/${a.id}`)} />
            ))}
            {!appts.length ? <Text style={[font.body, { color: colors.textMuted, padding: spacing.lg }]}>No bookings.</Text> : null}
          </Card>
          <SectionHeader title={`Orders (${orders.length})`} />
          <Card padded={false}>
            {orders.map((o) => (
              <ListItem key={o.id} title={`${o.id} · ${rupees(o.total)}`} subtitle={formatDate(o.createdAt.slice(0, 10))} right={<Row><Badge label={orderStatus(o).label} tone={orderStatus(o).tone} /></Row>} onPress={() => router.push(`/order/${o.id}`)} />
            ))}
            {!orders.length ? <Text style={[font.body, { color: colors.textMuted, padding: spacing.lg }]}>No orders.</Text> : null}
          </Card>
        </View>
      </Columns>
      <Button title="Back to customers" variant="ghost" onPress={() => goBack('/customers')} />
    </Screen>
  );
}
