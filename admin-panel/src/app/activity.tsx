import { useState } from 'react';
import { Text } from 'react-native';

import { DataTable } from '@/components/common';
import { Header, Input, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font } from '@/theme';
import { formatDateTime } from '@urja/shared/format';
import type { AdminAction } from '@urja/shared/types';

export default function Activity() {
  const { activity } = useAdmin();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const rows = activity.filter((a) => !term || `${a.action} ${a.target} ${a.admin}`.toLowerCase().includes(term));
  return (
    <Screen>
      <Header title="Activity log" subtitle="Every change made from the Admin Panel" />
      <Input icon="magnify" value={q} onChangeText={setQ} placeholder="Search actions" autoCapitalize="none" />
      <Text style={[font.small, { color: colors.textMuted }]}>This log can’t be edited or deleted. Super Admin can review it across all admins.</Text>
      <DataTable<AdminAction>
        rows={rows}
        rowKey={(a) => a.id}
        limit={300}
        columns={[
          { key: 'a', title: 'Action', flex: 1.1, render: (a) => a.action },
          { key: 't', title: 'On', flex: 2, render: (a) => a.target },
          { key: 'who', title: 'By', flex: 0.9, wideOnly: true, render: (a) => a.admin },
          { key: 'at', title: 'When', flex: 1, render: (a) => formatDateTime(a.at) },
        ]}
      />
    </Screen>
  );
}
