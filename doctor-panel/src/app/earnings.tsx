import { useState } from 'react';
import { Text, View } from 'react-native';

import { Columns, Segmented, StatCard } from '@/components/common';
import { Badge, Card, Divider, Header, KeyValue, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { PLATFORM_FEE } from '@/services/seed';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, rupees, toISODate } from '@urja/shared/format';

type Range = 'week' | 'month' | 'last30';

export default function Earnings() {
  const { appointments, payouts } = useDoctor();
  const [now] = useState(() => new Date());
  const [range, setRange] = useState<Range>('month');
  const today = toISODate(now);
  const from =
    range === 'week'
      ? toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6))
      : range === 'month'
        ? `${today.slice(0, 7)}-01`
        : toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));

  const done = appointments.filter((a) => a.status === 'completed' && a.date >= from && a.date <= today);
  const onlineGross = done.filter((a) => a.paymentStatus === 'paid' && a.mode === 'online').reduce((s, a) => s + a.fee, 0);
  const clinicPrepaid = done.filter((a) => a.paymentStatus === 'paid' && a.mode === 'offline' && a.paymentMethod !== 'cash_at_clinic' && a.paymentMethod !== 'upi_at_clinic').reduce((s, a) => s + a.fee, 0);
  const atClinic = done.filter((a) => a.mode === 'offline' && (a.paymentMethod === 'cash_at_clinic' || a.paymentMethod === 'upi_at_clinic'));
  const collected = atClinic.filter((a) => a.paymentStatus === 'paid').reduce((s, a) => s + a.fee, 0);
  const uncollected = atClinic.filter((a) => a.paymentStatus === 'pay_at_clinic');
  const viaUrja = onlineGross + clinicPrepaid;
  const fee = Math.round(viaUrja * PLATFORM_FEE);
  const net = viaUrja - fee + collected;
  const refunds = appointments.filter((a) => a.paymentStatus === 'refunded' && a.date >= from && a.date <= today).length;

  return (
    <Screen>
      <Header title="Earnings" subtitle="Consultation fees" />
      <Segmented
        options={[
          { value: 'week', label: 'Last 7 days' },
          { value: 'month', label: 'This month' },
          { value: 'last30', label: 'Last 30 days' },
        ]}
        value={range}
        onChange={setRange}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <StatCard icon="wallet-outline" label="Your earnings" value={rupees(net)} />
        <StatCard icon="account-check-outline" label="Consultations" value={String(done.length)} tint={colors.successLight} color={colors.success} />
        <StatCard icon="video-outline" label="Online" value={String(done.filter((a) => a.mode === 'online').length)} tint={colors.infoLight} color={colors.info} />
        <StatCard icon="hospital-building" label="In-clinic" value={String(done.filter((a) => a.mode === 'offline').length)} tint={colors.accentLight} color={colors.accent} />
      </View>

      <Columns>
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Breakdown" />
          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="Paid online via URJA" v={rupees(viaUrja)} />
            <KeyValue k={`URJA platform fee (${Math.round(PLATFORM_FEE * 100)}%)`} v={`− ${rupees(fee)}`} />
            <KeyValue k="Collected at clinic" v={rupees(collected)} />
            <Divider />
            <KeyValue k="Net earnings" v={rupees(net)} strong />
          </Card>
          {uncollected.length ? (
            <Notice tone="warning" icon="cash-clock" text={`${uncollected.length} completed clinic visit(s) still show fee “to collect” (${rupees(uncollected.reduce((s, a) => s + a.fee, 0))}). Mark them collected from the appointment.`} />
          ) : null}
          {refunds ? <Text style={[font.small, { color: colors.textMuted }]}>{refunds} refund(s) in this period are excluded.</Text> : null}
          <Text style={[font.small, { color: colors.textFaint }]}>Platform fee is a placeholder until it is configured in the Admin Panel.</Text>
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Payouts" />
          {payouts
            .slice()
            .reverse()
            .map((p) => (
              <Card key={p.id} style={{ gap: 4 }}>
                <Row>
                  <Text style={[font.bodyStrong, { flex: 1 }]}>{formatDate(p.periodFrom)} – {formatDate(p.periodTo)}</Text>
                  <Badge label={p.status === 'paid' ? 'PAID' : 'SCHEDULED'} tone={p.status === 'paid' ? 'success' : 'info'} />
                </Row>
                <Text style={font.h3}>{rupees(p.amount)}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{p.status === 'paid' ? `Credited ${formatDate(p.paidOn!)} · Ref ${p.reference}` : 'Will be credited to your registered bank account.'}</Text>
              </Card>
            ))}
          <Text style={[font.small, { color: colors.textFaint }]}>Online fees are paid out weekly. Bank details are managed by URJA Admin.</Text>
        </View>
      </Columns>
    </Screen>
  );
}
