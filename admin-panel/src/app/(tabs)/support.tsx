import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { DataTable, PageHeader, Segmented } from '@/components/common';
import { Badge, Row, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font } from '@/theme';
import { formatDateTime } from '@urja/shared/format';
import type { SupportTicket } from '@urja/shared/types';

type View = SupportTicket['status'];

export default function Support() {
  const { tickets } = useAdmin();
  const params = useLocalSearchParams<{ view?: View }>();
  const view: View = params.view ?? 'open';
  const last = (t: SupportTicket) => t.messages[t.messages.length - 1];
  const rows = tickets
    .filter((t) => t.status === view)
    .sort((a, b) => (a.priority !== b.priority ? (a.priority === 'high' ? -1 : 1) : last(a).at.localeCompare(last(b).at)));

  return (
    <Screen>
      <PageHeader title="Support" subtitle="Questions from customers and doctors. Oldest first, high priority on top." />
      <Segmented
        options={[
          { value: 'open', label: 'Open', count: tickets.filter((t) => t.status === 'open').length },
          { value: 'waiting', label: 'Waiting on user', count: tickets.filter((t) => t.status === 'waiting').length },
          { value: 'resolved', label: 'Resolved' },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />
      <Text style={[font.small, { color: colors.textMuted }]}>Phone and WhatsApp enquiries should be logged here too, so nothing is lost between shifts.</Text>
      <DataTable<SupportTicket>
        rows={rows}
        rowKey={(t) => t.id}
        empty="No tickets here."
        onRowPress={(t) => router.push(`/ticket/${t.id}`)}
        columns={[
          { key: 'sub', title: 'Subject', flex: 1.8, render: (t) => t.subject },
          { key: 'from', title: 'From', flex: 1.3, render: (t) => `${t.from.name}${t.from.kind === 'doctor' ? ' (doctor)' : ''}` },
          { key: 'cat', title: 'Topic', flex: 0.8, wideOnly: true, render: (t) => t.category },
          { key: 'last', title: 'Last message', flex: 1.1, render: (t) => `${last(t).from === 'admin' ? 'You · ' : ''}${formatDateTime(last(t).at)}` },
          {
            key: 'p',
            title: 'Priority',
            flex: 0.7,
            render: (t) => (
              <Row>
                <Badge label={t.priority === 'high' ? 'HIGH' : 'NORMAL'} tone={t.priority === 'high' ? 'danger' : 'neutral'} />
              </Row>
            ),
          },
        ]}
      />
    </Screen>
  );
}
