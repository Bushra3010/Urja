import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { DataTable, orderStatus, PageHeader, paymentLabel, Segmented } from '@/components/common';
import { Badge, Input, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font } from '@/theme';
import { formatDateTime, rupees } from '@urja/shared/format';
import type { Order, OrderStatus } from '@urja/shared/types';

type View = 'placed' | 'confirmed' | 'transit' | 'delivered' | 'return_requested' | 'closed' | 'all';

const inView: Record<View, (s: OrderStatus) => boolean> = {
  placed: (s) => s === 'placed',
  confirmed: (s) => s === 'confirmed',
  transit: (s) => s === 'dispatched' || s === 'out_for_delivery',
  delivered: (s) => s === 'delivered',
  return_requested: (s) => s === 'return_requested',
  closed: (s) => s === 'cancelled' || s === 'refunded',
  all: () => true,
};

export default function Orders() {
  const { orders } = useAdmin();
  const params = useLocalSearchParams<{ view?: View }>();
  const view: View = params.view ?? 'placed';
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const count = (v: View) => orders.filter((o) => inView[v](o.status)).length;
  const rows = orders.filter(
    (o) => inView[view](o.status) && (!term || o.id.toLowerCase().includes(term) || o.address.name.toLowerCase().includes(term) || o.address.phone.includes(term) || (o.shipment?.awb.toLowerCase().includes(term) ?? false)),
  );

  return (
    <Screen>
      <PageHeader title="Orders" subtitle="Confirm, pack and dispatch store orders; handle returns." />
      <Segmented
        options={[
          { value: 'placed', label: 'New', count: count('placed') },
          { value: 'confirmed', label: 'To dispatch', count: count('confirmed') },
          { value: 'transit', label: 'In transit', count: count('transit') },
          { value: 'delivered', label: 'Delivered' },
          { value: 'return_requested', label: 'Returns', count: count('return_requested') },
          { value: 'closed', label: 'Cancelled / refunded' },
          { value: 'all', label: 'All' },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />
      <Input icon="magnify" value={q} onChangeText={setQ} placeholder="Search order ID, customer, phone or AWB" autoCapitalize="none" />
      <Text style={[font.small, { color: colors.textMuted }]}>{rows.length} order{rows.length === 1 ? '' : 's'}{view === 'placed' || view === 'confirmed' ? ' · oldest first, the order to pack them in' : ''}</Text>
      <DataTable<Order>
        rows={view === 'placed' || view === 'confirmed' ? [...rows].reverse() : rows}
        rowKey={(o) => o.id}
        empty="No orders here."
        onRowPress={(o) => router.push(`/order/${o.id}`)}
        columns={[
          { key: 'id', title: 'Order', flex: 1, render: (o) => o.id },
          { key: 'cust', title: 'Customer', flex: 1.2, render: (o) => `${o.address.name}, ${o.address.city}` },
          { key: 'items', title: 'Items', flex: 0.6, render: (o) => String(o.items.reduce((x, i) => x + i.qty, 0)) },
          { key: 'total', title: 'Total', flex: 0.8, render: (o) => rupees(o.total) },
          { key: 'pay', title: 'Payment', flex: 1, wideOnly: true, render: (o) => `${o.paymentMethod === 'cod' ? 'COD' : paymentLabel[o.paymentMethod]}${o.paymentStatus === 'cod_pending' ? ' · due' : o.paymentStatus === 'refunded' ? ' · refunded' : ''}` },
          { key: 'placed', title: 'Placed', flex: 1.1, render: (o) => formatDateTime(o.createdAt) },
          { key: 'st', title: 'Status', flex: 1, render: (o) => <Badge label={orderStatus(o).label} tone={orderStatus(o).tone} /> },
        ]}
      />
    </Screen>
  );
}
