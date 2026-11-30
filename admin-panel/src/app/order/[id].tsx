import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ReasonForm } from '@/components/admin';
import { Columns, goBack, orderStatus, paymentLabel, showMessage } from '@/components/common';
import { Badge, Button, Card, Chip, Divider, EmptyState, Header, Icon, Input, KeyValue, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { formatDateTime, rupees } from '@urja/shared/format';
import { canCancelOrder, nextOrderStatus, orderStatusLabel, refundDue } from '@urja/shared/orders';

const COURIERS = ['Delhivery', 'Blue Dart', 'India Post', 'Shiprocket'];
const actionLabel: Record<string, string> = {
  confirmed: 'Confirm order',
  dispatched: 'Mark dispatched',
  out_for_delivery: 'Out for delivery',
  delivered: 'Mark delivered',
};

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useAdmin();
  const [panel, setPanel] = useState<'none' | 'cancel' | 'reject'>('none');
  const [courier, setCourier] = useState(COURIERS[0]);
  const [awb, setAwb] = useState('');
  const o = s.orders.find((x) => x.id === id);

  if (!o) {
    return (
      <Screen>
        <Header title="Order" />
        <EmptyState icon="package-variant-remove" title="Order not found" action="All orders" onAction={() => router.replace('/orders')} />
      </Screen>
    );
  }

  const st = orderStatus(o);
  const next = nextOrderStatus(o.status);
  const customer = s.customers.find((c) => c.id === o.customerId);
  const refund = s.refunds.find((r) => r.refType === 'order' && r.refId === o.id);
  const discreet = o.items.some((it) => s.products.find((p) => p.id === it.productId)?.discreet);
  const stockShort = o.status === 'placed' ? o.items.filter((it) => (s.products.find((p) => p.id === it.productId)?.stock ?? 0) < it.qty) : [];

  const advance = () => {
    const r = s.advanceOrder(o.id, next === 'dispatched' ? { courier, awb } : undefined);
    if (!r.ok) showMessage('Could not update order', r.error);
  };

  return (
    <Screen>
      <Header title={o.id} subtitle={`Placed ${formatDateTime(o.createdAt)}`} right={<Badge label={st.label} tone={st.tone} />} />
      {discreet ? <Notice tone="info" icon="package-variant-closed" text="Contains sexual-wellness products: ship in plain packaging with no product names on the outside." /> : null}
      {stockShort.length ? <Notice tone="warning" icon="archive-alert-outline" text={`Not enough stock for: ${stockShort.map((i) => i.name).join(', ')}. Restock before confirming, or cancel.`} /> : null}

      <Columns ratio={[1.2, 1]}>
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Items" />
          <Card style={{ gap: spacing.sm }}>
            {o.items.map((it) => (
              <Row key={it.productId} style={{ justifyContent: 'space-between' }}>
                <Text style={[font.body, { flex: 1 }]}>
                  {it.name} × {it.qty}
                </Text>
                <Text style={font.bodyStrong}>{rupees(it.price * it.qty)}</Text>
              </Row>
            ))}
            <Divider />
            <KeyValue k="Subtotal" v={rupees(o.subtotal)} />
            {o.discount ? <KeyValue k={`Discount${o.couponCode ? ` (${o.couponCode})` : ''}`} v={`− ${rupees(o.discount)}`} /> : null}
            <KeyValue k="Shipping" v={o.shipping ? rupees(o.shipping) : 'Free'} />
            <KeyValue k="Total" v={rupees(o.total)} strong />
          </Card>

          <SectionHeader title="Deliver to" />
          <Card style={{ gap: 4 }}>
            <Text style={font.bodyStrong}>{o.address.name} · +91 {o.address.phone}</Text>
            <Text style={[font.body, { color: colors.textMuted }]}>
              {o.address.line1}
              {o.address.line2 ? `, ${o.address.line2}` : ''}, {o.address.city}, {o.address.state} {o.address.pincode}
            </Text>
            {customer ? <Button title="Customer account" variant="secondary" size="sm" icon="account-outline" onPress={() => router.push(`/customer/${customer.id}`)} style={{ alignSelf: 'flex-start', marginTop: spacing.sm }} /> : null}
          </Card>

          <SectionHeader title="Timeline" />
          <Card style={{ gap: spacing.sm }}>
            {o.timeline.map((t, i) => (
              <Row key={i}>
                <Icon name={i === o.timeline.length - 1 ? 'circle-slice-8' : 'check-circle'} size={18} color={i === o.timeline.length - 1 ? colors.primary : colors.success} />
                <Text style={[font.body, { flex: 1 }]}>{orderStatusLabel[t.status]}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{formatDateTime(t.at)}</Text>
              </Row>
            ))}
            {o.shipment ? <Text style={[font.small, { color: colors.textMuted }]}>Shipped with {o.shipment.courier} · AWB {o.shipment.awb}</Text> : null}
            {o.cancelReason ? <Text style={[font.small, { color: colors.textMuted }]}>Cancel reason: {o.cancelReason}</Text> : null}
          </Card>
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Payment" />
          <Card style={{ gap: spacing.sm }}>
            <KeyValue k="Method" v={paymentLabel[o.paymentMethod] ?? o.paymentMethod} />
            <KeyValue k="Status" v={o.paymentStatus === 'cod_pending' ? 'Collect on delivery' : o.paymentStatus} />
            {refund ? <KeyValue k="Refund" v={`${rupees(refund.amount)} · ${refund.status}`} /> : null}
            {refund?.status === 'pending' ? <Button title="Go to refunds" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/payments', params: { view: 'refunds' } })} /> : null}
          </Card>

          {o.status === 'return_requested' ? (
            <>
              <SectionHeader title="Return request" />
              <Card style={{ gap: spacing.sm }}>
                <Text style={font.body}>“{o.returnReason ?? 'No reason given'}”</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>
                  {refund ? 'Return approved. The refund is processed from Payments; the order is marked refunded then.' : `Approving queues a refund of ${rupees(o.total)} and puts the items back in stock after pickup.`}
                </Text>
                {!refund && panel === 'none' ? (
                  <Row>
                    <Button title="Approve return" size="sm" icon="check" onPress={() => { const r = s.resolveReturn(o.id, true); if (!r.ok) showMessage('Could not approve', r.error); }} style={{ flex: 1 }} />
                    <Button title="Reject" size="sm" variant="danger" onPress={() => setPanel('reject')} style={{ flex: 1 }} />
                  </Row>
                ) : null}
              </Card>
              {panel === 'reject' ? (
                <ReasonForm title="Reject this return?" body="The order goes back to Delivered and the customer sees your reason." presets={['Outside 7-day window', 'Product was opened and used']} confirmLabel="Reject return" danger onSubmit={(r) => s.resolveReturn(o.id, false, r)} onClose={() => setPanel('none')} />
              ) : null}
            </>
          ) : null}

          {next || canCancelOrder(o) ? <SectionHeader title="Fulfilment" /> : null}
          {next && panel === 'none' ? (
            <Card style={{ gap: spacing.md }}>
              <Text style={[font.small, { color: colors.textMuted }]}>Next step: {orderStatusLabel[next]}. The customer is notified at every step.</Text>
              {next === 'dispatched' ? (
                <>
                  <Row style={{ flexWrap: 'wrap' }}>
                    {COURIERS.map((c) => (
                      <Chip key={c} label={c} selected={courier === c} onPress={() => setCourier(c)} />
                    ))}
                  </Row>
                  <Input label="Tracking (AWB) number" value={awb} onChangeText={setAwb} placeholder="e.g. AWB7700123" autoCapitalize="characters" />
                </>
              ) : null}
              {next === 'delivered' && o.paymentStatus === 'cod_pending' ? <Notice tone="info" text={`Marks ${rupees(o.total)} cash on delivery as collected.`} /> : null}
              <Button title={actionLabel[next]} icon="arrow-right" onPress={advance} disabled={next === 'confirmed' && stockShort.length > 0} />
            </Card>
          ) : null}
          {canCancelOrder(o) && panel === 'none' ? <Button title="Cancel order" icon="close-circle-outline" variant="danger" onPress={() => setPanel('cancel')} /> : null}
          {panel === 'cancel' ? (
            <ReasonForm
              title="Cancel this order?"
              body={refundDue(o) ? `${rupees(refundDue(o))} will be queued for refund. Items go back into stock.` : 'Cash on delivery, nothing to refund. Items go back into stock.'}
              presets={['Out of stock', 'Address not serviceable', 'Customer asked by phone', 'Suspected fraud']}
              confirmLabel="Cancel order"
              danger
              onSubmit={(r) => s.cancelOrder(o.id, r)}
              onClose={() => setPanel('none')}
            />
          ) : null}
        </View>
      </Columns>
      <Button title="Back to orders" variant="ghost" onPress={() => goBack('/orders')} />
    </Screen>
  );
}
