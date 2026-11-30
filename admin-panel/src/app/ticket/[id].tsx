import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { goBack, showMessage } from '@/components/common';
import { Badge, Button, Card, Chip, EmptyState, Header, Input, KeyValue, Row, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, radius, spacing } from '@/theme';
import { formatDateTime } from '@urja/shared/format';

const QUICK = [
  'Thanks for reaching out. We’re looking into this and will update you within 24 hours.',
  'Your refund has been processed. It takes 5–7 working days to reach your account.',
  'We’ve rescheduled your appointment and sent the new time by SMS.',
];

export default function Ticket() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useAdmin();
  const [text, setText] = useState('');
  const t = s.tickets.find((x) => x.id === id);

  if (!t) {
    return (
      <Screen>
        <Header title="Ticket" />
        <EmptyState icon="lifebuoy" title="Ticket not found" action="All tickets" onAction={() => router.replace('/support')} />
      </Screen>
    );
  }

  const send = (status: typeof t.status) => {
    const r = s.replyTicket(t.id, text, status);
    if (!r.ok) return showMessage(r.error);
    setText('');
  };
  const isOrder = t.refId?.startsWith('ORD');

  return (
    <Screen>
      <Header title={t.subject} subtitle={`${t.id} · ${t.from.name}${t.from.kind === 'doctor' ? ' (doctor)' : ''}`} right={<Badge label={t.status.toUpperCase()} tone={t.status === 'resolved' ? 'success' : t.status === 'waiting' ? 'info' : 'warning'} />} />
      <Card style={{ gap: spacing.sm }}>
        <KeyValue k="Topic" v={t.category} />
        <KeyValue k="Priority" v={t.priority} />
        <KeyValue k="Opened" v={formatDateTime(t.createdAt)} />
        <Row style={{ flexWrap: 'wrap' }}>
          {t.refId ? <Button title={`Open ${t.refId}`} size="sm" variant="secondary" onPress={() => router.push(isOrder ? `/order/${t.refId}` : `/appointment/${t.refId}`)} /> : null}
          <Button
            title={t.from.kind === 'doctor' ? 'Doctor profile' : 'Customer account'}
            size="sm"
            variant="secondary"
            onPress={() => router.push(t.from.kind === 'doctor' ? `/doctor/${t.from.id}` : `/customer/${t.from.id}`)}
          />
        </Row>
      </Card>

      <View style={{ gap: spacing.sm }}>
        {t.messages.map((m, i) => (
          <View key={i} style={{ alignSelf: m.from === 'admin' ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: m.from === 'admin' ? colors.primaryLight : colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: 4 }}>
            <Text style={font.body}>{m.text}</Text>
            <Text style={[font.tiny, { color: colors.textFaint }]}>{m.from === 'admin' ? 'URJA Support' : t.from.name} · {formatDateTime(m.at)}</Text>
          </View>
        ))}
      </View>

      <Card style={{ gap: spacing.md }}>
        <Row style={{ flexWrap: 'wrap' }}>
          {QUICK.map((q) => (
            <Chip key={q} label={`${q.slice(0, 38)}…`} onPress={() => setText(q)} />
          ))}
        </Row>
        <Input value={text} onChangeText={setText} placeholder="Write a reply…" multiline />
        <Row style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {t.status !== 'resolved' ? <Button title="Mark resolved" variant="ghost" size="sm" onPress={() => send('resolved')} /> : <Button title="Re-open" variant="ghost" size="sm" onPress={() => send('open')} />}
          <Button title="Reply & resolve" variant="secondary" size="sm" onPress={() => send('resolved')} disabled={!text.trim()} />
          <Button title="Reply" size="sm" icon="send" onPress={() => send('waiting')} disabled={!text.trim()} />
        </Row>
        <Text style={[font.tiny, { color: colors.textFaint }]}>“Reply” moves the ticket to Waiting on user. It re-opens when they answer.</Text>
      </Card>
      <Button title="Back to support" variant="ghost" onPress={() => goBack('/support')} />
    </Screen>
  );
}
