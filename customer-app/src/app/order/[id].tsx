import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { confirmAction } from '@/components/domain';
import { Badge, Button, Card, EmptyState, Header, Icon, KeyValue, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useT } from '@/i18n';
import { paymentLabel } from '@/services/payments';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import type { OrderStatus } from '@/types';
import { formatDateTime, rupees } from '@/utils/format';

const FLOW: OrderStatus[] = ['placed', 'confirmed', 'dispatched', 'out_for_delivery', 'delivered'];
const orderStatusLabel: Record<OrderStatus, string> = {
  placed: 'Order placed',
  confirmed: 'Confirmed',
  dispatched: 'Dispatched',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return requested',
  refunded: 'Refunded',
};

export default function OrderDetail() {
  const t = useT();
  const { id, new: isNew } = useLocalSearchParams<{ id: string; new?: string }>();
  const { orders, updateOrderStatus, notify } = useApp();
  const order = orders.find((o) => o.id === id);
  const [now] = useState(Date.now);

  if (!order) {
    return (
      <Screen>
        <Header title="Order" />
        <EmptyState icon="package-variant" title="Order not found" />
      </Screen>
    );
  }

  const stepIndex = FLOW.indexOf(order.status);
  const cancellable = ['placed', 'confirmed'].includes(order.status);
  const deliveredAt = order.timeline.find((x) => x.status === 'delivered')?.at;
  const returnable = order.status === 'delivered' && !!deliveredAt && now - new Date(deliveredAt).getTime() < 7 * 864e5;

  const advance = () => {
    const next = FLOW[stepIndex + 1];
    if (!next) return;
    updateOrderStatus(order.id, next);
    notify({ type: 'order', title: orderStatusLabel[next], body: `Order ${order.id} is now ${orderStatusLabel[next].toLowerCase()}.` });
  };

  return (
    <Screen>
      <Header title={isNew ? t('orderPlaced') : t('trackOrder')} subtitle={order.id} back={!isNew} />

      {isNew ? (
        <Card style={{ alignItems: 'center', gap: spacing.sm, backgroundColor: colors.successLight, borderColor: colors.successLight }}>
          <Icon name="check-decagram" size={56} color={colors.success} />
          <Text style={[font.h2, { color: colors.success }]}>{t('orderPlaced')}</Text>
          <Text style={[font.small, { color: colors.textMuted, textAlign: 'center' }]}>Expected delivery in 3–5 days. You’ll get updates by SMS, WhatsApp and push.</Text>
        </Card>
      ) : null}

      <Card style={{ gap: spacing.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={font.h3}>Status</Text>
          <Badge label={orderStatusLabel[order.status].toUpperCase()} tone={order.status === 'cancelled' || order.status === 'refunded' ? 'danger' : order.status === 'delivered' ? 'success' : 'info'} />
        </Row>
        {stepIndex >= 0 ? (
          FLOW.map((s, i) => {
            const done = i <= stepIndex;
            const at = order.timeline.find((x) => x.status === s)?.at;
            return (
              <Row key={s} style={{ alignItems: 'flex-start' }}>
                <View style={{ alignItems: 'center', width: 22 }}>
                  <Icon name={done ? 'check-circle' : 'circle-outline'} size={20} color={done ? colors.success : colors.textFaint} />
                  {i < FLOW.length - 1 ? <View style={{ width: 2, height: 22, backgroundColor: i < stepIndex ? colors.success : colors.border }} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[font.bodyStrong, { color: done ? colors.text : colors.textFaint }]}>{orderStatusLabel[s]}</Text>
                  {at ? <Text style={[font.small, { color: colors.textMuted }]}>{formatDateTime(at)}</Text> : null}
                </View>
              </Row>
            );
          })
        ) : (
          order.timeline.map((x) => <KeyValue key={x.status + x.at} k={orderStatusLabel[x.status]} v={formatDateTime(x.at)} />)
        )}
        {(__DEV__ || process.env.EXPO_PUBLIC_DEMO === "1") && stepIndex >= 0 && stepIndex < FLOW.length - 1 ? (
          <Button size="sm" variant="ghost" title="[Demo] Advance delivery status" onPress={advance} />
        ) : null}
      </Card>

      <SectionHeader title="Items" />
      <Card style={{ gap: spacing.sm }}>
        {order.items.map((i) => (
          <KeyValue key={i.productId} k={`${i.name} × ${i.qty}`} v={rupees(i.price * i.qty)} />
        ))}
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <KeyValue k={t('subtotal')} v={rupees(order.subtotal)} />
        {order.discount ? <KeyValue k={`${t('discount')}${order.couponCode ? ` (${order.couponCode})` : ''}`} v={`− ${rupees(order.discount)}`} /> : null}
        <KeyValue k={t('shipping')} v={order.shipping ? rupees(order.shipping) : t('free')} />
        <KeyValue k={t('total')} v={rupees(order.total)} strong />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Text style={font.h3}>{t('deliveryAddress')}</Text>
        <Text style={font.bodyStrong}>{order.address.name} · {order.address.phone}</Text>
        <Text style={[font.small, { color: colors.textMuted }]}>{[order.address.line1, order.address.line2, order.address.city, order.address.state, order.address.pincode].filter(Boolean).join(', ')}</Text>
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Text style={font.h3}>Payment</Text>
        <KeyValue k="Method" v={paymentLabel(order.paymentMethod)} />
        <KeyValue k="Status" v={{ paid: 'Paid', cod_pending: 'Pay on delivery', refunded: 'Refunded', failed: 'Failed' }[order.paymentStatus]} />
        {order.paymentStatus !== 'cod_pending' ? (
          <Button size="sm" variant="ghost" icon="receipt-text-outline" title="View digital receipt" onPress={() => router.push({ pathname: '/receipt', params: { kind: 'order', id: order.id } })} />
        ) : null}
      </Card>

      {order.paymentStatus === 'refunded' ? <Notice tone="success" text={`Refund of ${rupees(order.total)} initiated to ${paymentLabel(order.paymentMethod)}. It reflects in 5–7 working days.`} /> : null}

      {cancellable ? (
        <Button
          variant="danger"
          icon="close-circle-outline"
          title={t('cancelOrder')}
          onPress={() => confirmAction(t('cancelOrder'), order.paymentStatus === 'paid' ? 'Your payment will be refunded to the original method.' : 'Cancel this order?', t('cancelOrder'), () => updateOrderStatus(order.id, 'cancelled'))}
        />
      ) : null}
      {returnable ? (
        <Button variant="secondary" icon="keyboard-return" title={t('requestReturn')} onPress={() => confirmAction(t('requestReturn'), 'Unopened items can be returned within 7 days of delivery. A pickup will be scheduled.', t('requestReturn'), () => updateOrderStatus(order.id, 'return_requested'))} />
      ) : null}
      {order.status === 'return_requested' && (__DEV__ || process.env.EXPO_PUBLIC_DEMO === "1") ? (
        <Button size="sm" variant="ghost" title="[Demo] Mark return refunded" onPress={() => updateOrderStatus(order.id, 'refunded')} />
      ) : null}

      {isNew ? <Button variant="ghost" title="Continue shopping" onPress={() => router.replace('/shop')} /> : null}
    </Screen>
  );
}
