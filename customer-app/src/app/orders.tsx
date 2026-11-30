import { router } from 'expo-router';
import { Text } from 'react-native';

import { Badge, Card, EmptyState, Header, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import type { OrderStatus } from '@/types';
import { formatDateTime, rupees } from '@/utils/format';

const label: Record<OrderStatus, string> = {
  placed: 'Placed', confirmed: 'Confirmed', dispatched: 'Dispatched', out_for_delivery: 'Out for delivery',
  delivered: 'Delivered', cancelled: 'Cancelled', return_requested: 'Return requested', refunded: 'Refunded',
};

export default function Orders() {
  const t = useT();
  const { orders } = useApp();
  return (
    <Screen>
      <Header title={t('myOrders')} />
      {orders.length ? (
        orders.map((o) => (
          <Card key={o.id} onPress={() => router.push(`/order/${o.id}`)} style={{ gap: spacing.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={font.bodyStrong}>{o.id}</Text>
              <Badge label={label[o.status].toUpperCase()} tone={o.status === 'delivered' ? 'success' : o.status === 'cancelled' || o.status === 'refunded' ? 'danger' : 'info'} />
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</Text>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[font.small, { color: colors.textMuted }]}>{formatDateTime(o.createdAt)}</Text>
              <Text style={font.bodyStrong}>{rupees(o.total)}</Text>
            </Row>
          </Card>
        ))
      ) : (
        <EmptyState icon="package-variant" title="No orders yet" action="Start shopping" onAction={() => router.push('/shop')} />
      )}
    </Screen>
  );
}
