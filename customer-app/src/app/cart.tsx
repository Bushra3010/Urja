import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { ProductArt, useRequireAuth } from '@/components/domain';
import { Button, Card, EmptyState, Header, KeyValue, Notice, Row, Screen, Stepper } from '@/components/ui';
import { useT } from '@/i18n';
import { FREE_SHIPPING_ABOVE, priceCart, useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import { rupees } from '@/utils/format';

export default function Cart() {
  const t = useT();
  const { cart, setQty } = useApp();
  const requireAuth = useRequireAuth();
  const priced = priceCart(cart);

  if (!priced.lines.length) {
    return (
      <Screen>
        <Header title={t('cart')} />
        <EmptyState icon="cart-outline" title={t('emptyCart')} body="Explore authentic Ayurvedic medicines and wellness products." action="Start shopping" onAction={() => router.replace('/shop')} />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Text style={[font.small, { color: colors.textMuted }]}>{t('total')}</Text>
            <Text style={font.h2}>{rupees(priced.total)}</Text>
          </View>
          <Button title={t('checkout')} icon="arrow-right" style={{ minWidth: 170 }} onPress={() => requireAuth(() => router.push('/checkout'), '/cart')} />
        </Row>
      }
    >
      <Header title={t('cart')} subtitle={`${priced.lines.length} items`} />
      {priced.shipping ? (
        <Notice icon="truck-delivery-outline" text={`Add ${rupees(FREE_SHIPPING_ABOVE - priced.subtotal)} more for free delivery`} />
      ) : (
        <Notice tone="success" icon="truck-check-outline" text="You get free delivery on this order" />
      )}
      {priced.lines.map((l) => (
        <Card key={l.productId} onPress={() => router.push(`/product/${l.productId}`)}>
          <Row gap={spacing.md}>
            <View style={{ width: 76 }}>
              <ProductArt product={l.product} height={76} iconSize={30} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={font.bodyStrong} numberOfLines={2}>{l.product.name}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{l.product.size}</Text>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={font.bodyStrong}>{rupees(l.product.price * l.qty)}</Text>
                <Stepper value={l.qty} onChange={(q) => setQty(l.productId, q)} />
              </Row>
            </View>
          </Row>
        </Card>
      ))}
      <Card style={{ gap: spacing.sm }}>
        <KeyValue k="MRP total" v={rupees(priced.mrpTotal)} />
        <KeyValue k="Product discount" v={`− ${rupees(priced.mrpTotal - priced.subtotal)}`} />
        <KeyValue k={t('shipping')} v={priced.shipping ? rupees(priced.shipping) : t('free')} />
        <KeyValue k={t('total')} v={rupees(priced.total)} strong />
        <Text style={[font.small, { color: colors.textMuted }]}>Apply coupons at checkout</Text>
      </Card>
    </Screen>
  );
}
