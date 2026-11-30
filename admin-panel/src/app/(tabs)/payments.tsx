import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ReasonForm, useNames } from '@/components/admin';
import { DataTable, PageHeader, paymentLabel, Segmented, showMessage, StatCard } from '@/components/common';
import { Badge, Button, Card, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { weekRange } from '@/services/seed';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatDateTime, rupees, toISODate } from '@urja/shared/format';
import { paidAtClinic, PLATFORM_FEE } from '@urja/shared/payouts';
import type { Payout, PaymentMethodId, Refund } from '@urja/shared/types';

type View_ = 'transactions' | 'refunds' | 'payouts';
type Txn = { id: string; kind: 'Order' | 'Consultation'; ref: string; who: string; amount: number; method: PaymentMethodId; status: string; at: string };

export default function Payments() {
  const s = useAdmin();
  const names = useNames();
  const params = useLocalSearchParams<{ view?: View_ }>();
  const view: View_ = params.view ?? 'transactions';
  const [paying, setPaying] = useState<string>();
  const [now] = useState(() => new Date());
  const since = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));

  // Money that moved through URJA's payment gateway (clinic-desk payments and unpaid COD are excluded).
  const txns: Txn[] = [
    ...s.orders
      .filter((o) => o.paymentStatus === 'paid' || o.paymentStatus === 'refunded')
      .map((o) => ({ id: `T-${o.id}`, kind: 'Order' as const, ref: o.id, who: o.address.name, amount: o.total, method: o.paymentMethod, status: o.paymentStatus, at: o.createdAt })),
    ...s.appointments
      .filter((a) => !paidAtClinic(a) && (a.paymentStatus === 'paid' || a.paymentStatus === 'refunded'))
      .map((a) => ({ id: `T-${a.id}`, kind: 'Consultation' as const, ref: a.id, who: a.patient.name, amount: a.fee, method: a.paymentMethod, status: a.paymentStatus, at: a.createdAt })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const recent = txns.filter((t) => t.at.slice(0, 10) >= since);
  const collected = recent.reduce((x, t) => x + t.amount, 0);
  const pendingRefunds = s.refunds.filter((r) => r.status === 'pending');
  const doneRefunds = s.refunds.filter((r) => r.status === 'processed').sort((a, b) => (b.processedAt ?? '').localeCompare(a.processedAt ?? ''));
  const scheduled = s.payouts.filter((p) => p.status === 'scheduled');
  const lastWeek = weekRange(now, 1);

  const process = (r: Refund) => {
    const res = s.processRefund(r.id);
    if (!res.ok) showMessage('Could not process', res.error);
  };

  const run = () => {
    const res = s.runPayouts();
    if (!res.ok) showMessage('Nothing to create', res.error);
    else showMessage('Payouts created', `${res.count} doctor payout(s) for ${formatDate(lastWeek.from)} – ${formatDate(lastWeek.to)} are ready to transfer.`);
  };

  const openRef = (kind: 'order' | 'appointment', id: string) => router.push(kind === 'order' ? `/order/${id}` : `/appointment/${id}`);

  return (
    <Screen>
      <PageHeader title="Payments" subtitle="Online payments, refunds and doctor payouts." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <StatCard icon="cash-multiple" label="Paid online, 30 days" value={rupees(collected)} hint={`${recent.length} payments`} />
        <StatCard icon="cash-refund" label="Refunds to process" value={String(pendingRefunds.length)} hint={rupees(pendingRefunds.reduce((x, r) => x + r.amount, 0))} tint={colors.warningLight} color={colors.warning} onPress={() => router.setParams({ view: 'refunds' })} />
        <StatCard icon="bank-transfer-out" label="Payouts to transfer" value={String(scheduled.length)} hint={rupees(scheduled.reduce((x, p) => x + p.amount, 0))} tint={colors.infoLight} color={colors.info} onPress={() => router.setParams({ view: 'payouts' })} />
      </View>
      <Segmented
        options={[
          { value: 'transactions', label: 'Transactions' },
          { value: 'refunds', label: 'Refunds', count: pendingRefunds.length },
          { value: 'payouts', label: 'Doctor payouts', count: scheduled.length },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />

      {view === 'transactions' ? (
        <>
          <Text style={[font.small, { color: colors.textMuted }]}>Payments made through URJA. Cash and UPI paid at the clinic desk are recorded on the appointment instead.</Text>
          <DataTable<Txn>
            rows={txns}
            rowKey={(t) => t.id}
            limit={150}
            onRowPress={(t) => openRef(t.kind === 'Order' ? 'order' : 'appointment', t.ref)}
            columns={[
              { key: 'who', title: 'Paid by', flex: 1.2, render: (t) => t.who },
              { key: 'kind', title: 'For', flex: 1.2, render: (t) => `${t.kind} · ${t.ref}` },
              { key: 'amt', title: 'Amount', flex: 0.7, align: 'right', render: (t) => rupees(t.amount) },
              { key: 'm', title: 'Method', flex: 0.9, wideOnly: true, render: (t) => paymentLabel[t.method] ?? t.method },
              { key: 'at', title: 'When', flex: 1.1, wideOnly: true, render: (t) => formatDateTime(t.at) },
              { key: 'st', title: 'Status', flex: 0.8, render: (t) => <Badge label={t.status.toUpperCase()} tone={t.status === 'refunded' ? 'neutral' : 'success'} /> },
            ]}
          />
        </>
      ) : null}

      {view === 'refunds' ? (
        <>
          <Notice icon="information-outline" text="Processing sends the money back to the original payment method (5–7 working days to reach the customer). The customer is notified." />
          <SectionHeader title={`To process (${pendingRefunds.length})`} />
          <DataTable<Refund>
            rows={pendingRefunds}
            rowKey={(r) => r.id}
            empty="No refunds waiting."
            columns={[
              { key: 'ref', title: 'For', flex: 1.1, render: (r) => <Button title={r.refId} variant="ghost" size="sm" onPress={() => openRef(r.refType, r.refId)} style={{ paddingHorizontal: 0 }} /> },
              { key: 'amt', title: 'Amount', flex: 0.7, render: (r) => rupees(r.amount) },
              { key: 'm', title: 'To', flex: 0.8, render: (r) => paymentLabel[r.method] ?? r.method },
              { key: 'why', title: 'Reason', flex: 1.6, wideOnly: true, render: (r) => r.reason },
              { key: 'at', title: 'Requested', flex: 1, wideOnly: true, render: (r) => formatDateTime(r.createdAt) },
              { key: 'go', title: '', flex: 0.8, align: 'right', render: (r) => <Button title="Process" size="sm" onPress={() => process(r)} /> },
            ]}
          />
          <SectionHeader title="Processed" />
          <DataTable<Refund>
            rows={doneRefunds}
            rowKey={(r) => r.id}
            limit={30}
            empty="None yet."
            columns={[
              { key: 'ref', title: 'For', flex: 1.1, render: (r) => r.refId },
              { key: 'amt', title: 'Amount', flex: 0.7, render: (r) => rupees(r.amount) },
              { key: 'why', title: 'Reason', flex: 1.6, wideOnly: true, render: (r) => r.reason },
              { key: 'at', title: 'Processed', flex: 1, render: (r) => (r.processedAt ? formatDateTime(r.processedAt) : '—') },
            ]}
          />
        </>
      ) : null}

      {view === 'payouts' ? (
        <>
          <Card style={{ gap: spacing.sm }}>
            <Text style={font.h3}>Weekly payouts</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>
              Doctors are paid every week for completed visits that patients paid online through URJA, minus the {Math.round(PLATFORM_FEE * 100)}% platform fee. Fees paid at the clinic desk are kept by the doctor and not included. The Doctor Panel uses the same calculation.
            </Text>
            <Text style={[font.tiny, { color: colors.textFaint }]}>The platform fee is set by Super Admin. {Math.round(PLATFORM_FEE * 100)}% is a placeholder.</Text>
            <Row style={{ flexWrap: 'wrap' }}>
              <Button title={`Create payouts for ${formatDate(lastWeek.from)} – ${formatDate(lastWeek.to)}`} icon="calculator-variant-outline" size="sm" onPress={run} />
            </Row>
          </Card>
          {paying ? (
            <ReasonForm
              title={`Mark ${names.doctor(s.payouts.find((p) => p.id === paying)?.doctorId)}'s payout as paid`}
              body={`Enter the bank transfer reference for ${rupees(s.payouts.find((p) => p.id === paying)?.amount ?? 0)}. The doctor sees it in their Earnings.`}
              placeholder="UTR / transfer reference"
              confirmLabel="Mark paid"
              onSubmit={(ref) => s.markPayoutPaid(paying, ref)}
              onClose={() => setPaying(undefined)}
            />
          ) : null}
          <DataTable<Payout>
            rows={[...s.payouts].sort((a, b) => (a.status === b.status ? b.periodTo.localeCompare(a.periodTo) : a.status === 'scheduled' ? -1 : 1))}
            rowKey={(p) => p.id}
            limit={60}
            empty="No payouts yet."
            columns={[
              { key: 'doc', title: 'Doctor', flex: 1.4, render: (p) => names.doctor(p.doctorId) },
              { key: 'period', title: 'Week', flex: 1.2, render: (p) => `${formatDate(p.periodFrom)} – ${formatDate(p.periodTo)}` },
              { key: 'amt', title: 'Amount', flex: 0.8, align: 'right', render: (p) => rupees(p.amount) },
              { key: 'bank', title: 'Bank', flex: 1, wideOnly: true, render: (p) => { const b = s.accounts.find((a) => a.doctorId === p.doctorId)?.bank; return b ? `${b.name} ••${b.accountLast4}` : 'Not added'; } },
              {
                key: 'st',
                title: 'Status',
                flex: 1.1,
                render: (p) =>
                  p.status === 'paid' ? (
                    <View style={{ gap: 2 }}>
                      <Badge label="PAID" tone="success" />
                      <Text style={[font.tiny, { color: colors.textFaint }]}>{p.reference}</Text>
                    </View>
                  ) : (
                    <Button title="Mark paid" size="sm" variant="secondary" onPress={() => setPaying(p.id)} />
                  ),
              },
            ]}
          />
        </>
      ) : null}
    </Screen>
  );
}
