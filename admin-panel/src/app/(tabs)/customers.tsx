import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { DataTable, PageHeader } from '@/components/common';
import { Badge, Chip, Input, Row, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font } from '@/theme';
import { formatDate } from '@urja/shared/format';
import type { Customer } from '@urja/shared/types';

export default function Customers() {
  const { customers, orders, appointments } = useAdmin();
  const [q, setQ] = useState('');
  const [blocked, setBlocked] = useState(false);
  const term = q.trim().toLowerCase();
  const rows = customers
    .filter((c) => (!blocked || c.status === 'blocked') && (!term || c.name.toLowerCase().includes(term) || c.phone.includes(term) || (c.email ?? '').includes(term) || c.id.toLowerCase().includes(term)))
    .sort((a, b) => b.joinedOn.localeCompare(a.joinedOn));

  return (
    <Screen>
      <PageHeader title="Customers" subtitle="Accounts, bookings and orders. Medical records are not visible to Admin." />
      <Input icon="magnify" value={q} onChangeText={setQ} placeholder="Search name, phone, email or ID" autoCapitalize="none" />
      <Row>
        <Chip label="Blocked only" icon="account-cancel-outline" selected={blocked} onPress={() => setBlocked(!blocked)} />
      </Row>
      <Text style={[font.small, { color: colors.textMuted }]}>{rows.length} customer{rows.length === 1 ? '' : 's'}</Text>
      <DataTable<Customer>
        rows={rows}
        rowKey={(c) => c.id}
        onRowPress={(c) => router.push(`/customer/${c.id}`)}
        columns={[
          { key: 'name', title: 'Name', flex: 1.3, render: (c) => c.name },
          { key: 'phone', title: 'Phone', flex: 1, render: (c) => `+91 ${c.phone}` },
          { key: 'city', title: 'City', flex: 0.8, wideOnly: true, render: (c) => c.city ?? '—' },
          { key: 'appts', title: 'Bookings', flex: 0.7, align: 'right', render: (c) => String(appointments.filter((a) => a.patient.id === c.id).length) },
          { key: 'orders', title: 'Orders', flex: 0.6, align: 'right', render: (c) => String(orders.filter((o) => o.customerId === c.id).length) },
          { key: 'joined', title: 'Joined', flex: 0.9, wideOnly: true, render: (c) => formatDate(c.joinedOn) },
          { key: 'st', title: 'Status', flex: 0.8, render: (c) => <Badge label={c.status.toUpperCase()} tone={c.status === 'blocked' ? 'danger' : 'success'} /> },
        ]}
      />
    </Screen>
  );
}
