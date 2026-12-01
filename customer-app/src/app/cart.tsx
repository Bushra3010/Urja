import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { confirmAction, ProductCard, useRequireAuth } from '@/components/domain';
import { Button, EmptyState, Header, Icon, KeyValue, Notice, Row, Screen, SectionHeader, Stepper } from '@/components/ui';
import { products } from '@/data/catalog';
import { productImage } from '@/data/images';
import { useT } from '@/i18n';
import { FREE_SHIPPING_ABOVE, priceCart, useApp } from '@/store/AppStore';
import { colors, font, radius, spacing } from '@/theme';
import { rupees } from '@/utils/format';

export default function Cart() {
  const t = useT();
  const { cart, setQty } = useApp();
  const requireAuth = useRequireAuth();
  const priced = priceCart(cart);

  if (!priced.lines.length) {
    return (
      <Screen>
        <Header title="My Cart" />
        <EmptyState icon="cart-outline" title={t('emptyCart')} body="Explore authentic Ayurvedic medicines and wellness products." action="Start shopping" onAction={() => router.replace('/shop')} />
      </Screen>
    );
  }

  const discount = priced.mrpTotal - priced.subtotal;
  const suggestions = products.filter((p) => p.inStock && !cart.some((c) => c.productId === p.id)).slice(0, 6);
  const clearCart = () => confirmAction('Clear cart?', 'All items will be removed from your cart.', 'Clear', () => priced.lines.forEach((l) => setQty(l.productId, 0)));

  return (
    <Screen
      footer={
        <Button
          title={`Proceed to Pay · ${rupees(priced.total)}`}
          variant="orange"
          onPress={() => requireAuth(() => router.push('/checkout'), '/cart')}
        />
      }
    >
      <Header
        title="My Cart"
        right={
          <Pressable accessibilityLabel="Clear cart" onPress={clearCart} hitSlop={8}>
            <Icon name="trash-can-outline" size={24} />
          </Pressable>
        }
      />

      {priced.lines.map((l) => (
        <View key={l.productId} style={styles.item}>
          <Pressable onPress={() => router.push(`/product/${l.productId}`)} style={styles.thumb}>
            <Image source={productImage(l.productId)} style={{ width: '88%', height: '88%' }} resizeMode="contain" />
          </Pressable>
          <View style={{ flex: 1, gap: 6 }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text style={[font.bodyStrong, { flex: 1 }]} numberOfLines={2}>{l.product.name}</Text>
              <Icon name="chevron-right" size={20} color={colors.textFaint} />
            </Row>
            <Text style={font.h3}>{rupees(l.product.price * l.qty)}</Text>
            <View style={{ alignSelf: 'flex-start' }}>
              <Stepper value={l.qty} onChange={(q) => setQty(l.productId, q)} />
            </View>
          </View>
        </View>
      ))}

      {priced.shipping ? (
        <Notice icon="truck-delivery-outline" text={`Add ${rupees(FREE_SHIPPING_ABOVE - priced.subtotal)} more for free delivery`} />
      ) : (
        <Notice tone="success" icon="truck-check-outline" text="You get free delivery on this order" />
      )}

      <View style={styles.summary}>
        <KeyValue k="Subtotal" v={rupees(priced.mrpTotal)} />
        {discount ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={[font.body, { color: colors.textMuted }]}>Discount</Text>
            <Text style={[font.bodyStrong, { color: colors.success }]}>-{rupees(discount)}</Text>
          </Row>
        ) : null}
        <KeyValue k={t('shipping')} v={priced.shipping ? rupees(priced.shipping) : t('free')} />
        <View style={styles.rule} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={font.h3}>Total</Text>
          <Text style={[font.h2]}>{rupees(priced.total)}</Text>
        </Row>
        <Text style={[font.small, { color: colors.textMuted }]}>Apply coupons at checkout</Text>
      </View>

      {suggestions.length ? (
        <>
          <SectionHeader title="You May Also Like" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg, paddingVertical: 4 }}>
            {suggestions.map((p) => (
              <ProductCard key={p.id} product={p} width={160} />
            ))}
          </ScrollView>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: '#EEEFED' },
  thumb: { width: 92, height: 92, borderRadius: radius.md, backgroundColor: '#F4F5F3', alignItems: 'center', justifyContent: 'center' },
  summary: { gap: spacing.sm, paddingVertical: spacing.sm },
  rule: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
});
