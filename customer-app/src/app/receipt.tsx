import { useLocalSearchParams } from 'expo-router';
import { Share, Text, View } from 'react-native';

import { Button, Card, Divider, EmptyState, Header, Icon, KeyValue, Row, Screen } from '@/components/ui';
import { doctors } from '@/data/catalog';
import { paymentLabel } from '@/services/payments';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatDateTime, formatTime, rupees } from '@/utils/format';

export default function Receipt() {
  const { kind, id } = useLocalSearchParams<{ kind: 'order' | 'appointment'; id: string }>();
  const { orders, appointments, transactions, user } = useApp();
  const txn = transactions.find((x) => x.refId === id && x.status === 'success');
  const order = kind === 'order' ? orders.find((o) => o.id === id) : undefined;
  const appt = kind === 'appointment' ? appointments.find((a) => a.id === id) : undefined;

  if (!order && !appt) {
    return (
      <Screen>
        <Header title="Receipt" />
        <EmptyState icon="receipt-text-outline" title="Receipt not found" />
      </Screen>
    );
  }

  const amount = order?.total ?? appt?.fee ?? 0;
  const lines = order
    ? order.items.map((i) => ({ k: `${i.name} × ${i.qty}`, v: rupees(i.price * i.qty) }))
    : [{ k: `Consultation — ${doctors.find((d) => d.id === appt?.doctorId)?.name} (${appt ? `${formatDate(appt.date)} ${formatTime(appt.time)}` : ''})`, v: rupees(appt?.fee ?? 0) }];

  const text = [`URJA — Payment receipt`, `Receipt for ${id}`, ...lines.map((l) => `${l.k}: ${l.v}`), `Total paid: ${rupees(amount)}`, `Txn: ${txn?.id ?? '-'}`].join('\n');

  return (
    <Screen>
      <Header title="Digital receipt" />
      <Card style={{ gap: spacing.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row>
            <Icon name="leaf" size={24} color={colors.accent} />
            <Text style={[font.h2, { color: colors.primary, letterSpacing: 3 }]}>URJA</Text>
          </Row>
          <Text style={[font.tiny, { color: colors.success }]}>PAID</Text>
        </Row>
        <Divider />
        <KeyValue k="Receipt for" v={id} />
        <KeyValue k="Billed to" v={user?.name || user?.phone || user?.email || '-'} />
        <KeyValue k="Date" v={txn ? formatDateTime(txn.at) : '-'} />
        <KeyValue k="Payment" v={paymentLabel(order?.paymentMethod ?? appt!.paymentMethod)} />
        <KeyValue k="Transaction ID" v={txn?.id ?? '-'} />
        <Divider />
        {lines.map((l) => <KeyValue key={l.k} k={l.k} v={l.v} />)}
        {order?.discount ? <KeyValue k="Discount" v={`− ${rupees(order.discount)}`} /> : null}
        {order ? <KeyValue k="Shipping" v={order.shipping ? rupees(order.shipping) : 'Free'} /> : null}
        <Divider />
        <KeyValue k="Total paid" v={rupees(amount)} strong />
        <View>
          <Text style={[font.tiny, { color: colors.textFaint }]}>This is a computer-generated receipt. GSTIN and invoice PDF will be issued by the backend.</Text>
        </View>
      </Card>
      <Button icon="share-variant" title="Share / save receipt" onPress={() => Share.share({ message: text })} />
    </Screen>
  );
}
