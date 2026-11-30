import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Badge, Card, EmptyState, Header, Icon, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { paymentLabel } from '@/services/payments';
import { useApp } from '@/store/AppStore';
import { colors, font } from '@/theme';
import { formatDateTime, rupees } from '@/utils/format';

const tone = { success: 'success', failed: 'danger', refunded: 'info', pending: 'warning' } as const;

export default function PaymentHistory() {
  const t = useT();
  const { transactions } = useApp();
  return (
    <Screen>
      <Header title={t('paymentHistory')} subtitle="Payments, refunds & failed attempts" />
      {transactions.length ? (
        transactions.map((x) => (
          <Card
            key={x.id + x.at}
            onPress={x.refId !== '-' ? () => router.push(x.refType === 'order' ? `/order/${x.refId}` : `/appointment/${x.refId}`) : undefined}
          >
            <Row>
              <Icon name={x.refType === 'order' ? 'shopping-outline' : 'stethoscope'} size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong}>{x.refType === 'order' ? 'Product order' : 'Consultation'}{x.refId !== '-' ? ` · ${x.refId}` : ''}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{paymentLabel(x.method)} · {formatDateTime(x.at)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={[font.bodyStrong, { color: x.status === 'refunded' ? colors.success : colors.text }]}>{x.status === 'refunded' ? '+' : ''}{rupees(x.amount)}</Text>
                <Badge label={x.status.toUpperCase()} tone={tone[x.status]} />
              </View>
            </Row>
          </Card>
        ))
      ) : (
        <EmptyState icon="receipt-text-outline" title="No transactions yet" />
      )}
    </Screen>
  );
}
