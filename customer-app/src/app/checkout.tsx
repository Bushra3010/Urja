import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PaymentMethodList, PaymentSheet } from '@/components/booking';
import { useRequireAuth } from '@/components/domain';
import { AddressForm } from '@/components/AddressForm';
import { Button, Card, EmptyState, Header, Icon, Input, KeyValue, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { coupons } from '@/data/catalog';
import { useT } from '@/i18n';
import { findCoupon, priceCart, useApp } from '@/store/AppStore';
import { colors, font, radius, spacing } from '@/theme';
import type { CartItem, Coupon, PaymentMethodId } from '@/types';
import { rupees } from '@/utils/format';

export default function Checkout() {
  const t = useT();
  const { buyNow, qty, coupon: couponParam } = useLocalSearchParams<{ buyNow?: string; qty?: string; coupon?: string }>();
  const { cart, user, addresses, placeOrder, recordFailedPayment } = useApp();
  const requireAuth = useRequireAuth();

  const items: CartItem[] = useMemo(() => (buyNow ? [{ productId: buyNow, qty: Math.max(1, Number(qty) || 1) }] : cart), [buyNow, qty, cart]);
  // A product card's offer can pre-apply its coupon (?coupon=CODE) when the order qualifies.
  const [coupon, setCoupon] = useState<Coupon | undefined>(() => (couponParam ? findCoupon(couponParam, priceCart(items).subtotal).coupon : undefined));
  const [couponInput, setCouponInput] = useState(coupon?.code ?? '');
  const [couponError, setCouponError] = useState<string>();
  const priced = priceCart(items, coupon);

  const [addressId, setAddressId] = useState<string | undefined>(addresses[0]?.id);
  const [addingAddress, setAddingAddress] = useState(addresses.length === 0);
  const address = addresses.find((a) => a.id === addressId);
  const [method, setMethod] = useState<PaymentMethodId>();
  const [paying, setPaying] = useState(false);

  if (!user) {
    return (
      <Screen>
        <Header title={t('checkout')} />
        <EmptyState icon="account-lock-outline" title={t('loginRequired')} action={t('login')} onAction={() => requireAuth(() => {})} />
      </Screen>
    );
  }
  if (!priced.lines.length) {
    return (
      <Screen>
        <Header title={t('checkout')} />
        <EmptyState icon="cart-outline" title={t('emptyCart')} action="Start shopping" onAction={() => router.replace('/shop')} />
      </Screen>
    );
  }

  const applyCoupon = (code = couponInput) => {
    const res = findCoupon(code, priced.subtotal);
    setCoupon(res.coupon);
    setCouponError(res.error);
    if (res.coupon) setCouponInput(res.coupon.code);
  };

  const finish = (txnId?: string) => {
    if (!address || !method) return;
    setPaying(false);
    const order = placeOrder({ address, coupon, method, txnId, items: buyNow ? items : undefined });
    router.replace({ pathname: '/order/[id]', params: { id: order.id, new: '1' } });
  };

  return (
    <Screen
      footer={
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Text style={[font.small, { color: colors.textMuted }]}>{t('total')}</Text>
            <Text style={font.h2}>{rupees(priced.total)}</Text>
          </View>
          <Button
            title={method === 'cod' ? t('placeOrder') : `Pay ${rupees(priced.total)}`}
            icon="lock-outline"
            disabled={!address || !method}
            style={{ minWidth: 180 }}
            onPress={() => (method === 'cod' ? finish() : setPaying(true))}
          />
        </Row>
      }
    >
      <Header title={t('checkout')} />

      <SectionHeader title={t('deliveryAddress')} action={addingAddress ? undefined : '+ Add new'} onAction={() => setAddingAddress(true)} />
      {addresses.map((a) => {
        const selected = a.id === addressId;
        return (
          <Pressable key={a.id} onPress={() => setAddressId(a.id)} style={{ padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? colors.primary : colors.border, backgroundColor: colors.surface }}>
            <Row style={{ alignItems: 'flex-start' }}>
              <Icon name={selected ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={selected ? colors.primary : colors.textFaint} />
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong}>{a.label} · {a.name}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(', ')}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{a.phone}</Text>
              </View>
            </Row>
          </Pressable>
        );
      })}
      {addingAddress ? (
        <Card>
          <AddressForm
            defaults={{ name: user.name, phone: user.phone ?? '' }}
            onSaved={(id) => {
              setAddressId(id);
              setAddingAddress(false);
            }}
            onCancel={addresses.length ? () => setAddingAddress(false) : undefined}
          />
        </Card>
      ) : null}

      <SectionHeader title="Order summary" />
      <Card style={{ gap: spacing.sm }}>
        {priced.lines.map((l) => (
          <KeyValue key={l.productId} k={`${l.product.name} × ${l.qty}`} v={rupees(l.product.price * l.qty)} />
        ))}
      </Card>

      <SectionHeader title={t('couponCode')} />
      <Row>
        <Input style={{ flex: 1 }} icon="ticket-percent-outline" placeholder="Enter code" autoCapitalize="characters" value={couponInput} onChangeText={setCouponInput} error={couponError} />
        <Button title={coupon ? t('remove') : t('apply')} variant="secondary" style={{ alignSelf: 'flex-start' }} onPress={() => (coupon ? (setCoupon(undefined), setCouponInput('')) : applyCoupon())} />
      </Row>
      {!coupon ? (
        <View style={{ gap: spacing.xs }}>
          {coupons.map((c) => (
            <Pressable key={c.code} onPress={() => applyCoupon(c.code)}>
              <Row>
                <Icon name="tag-outline" size={16} color={colors.accent} />
                <Text style={[font.smallStrong, { color: colors.accent }]}>{c.code}</Text>
                <Text style={[font.small, { color: colors.textMuted, flex: 1 }]} numberOfLines={1}>{c.description}</Text>
              </Row>
            </Pressable>
          ))}
        </View>
      ) : (
        <Notice tone="success" icon="check-circle-outline" text={`${coupon.code} applied — you save ${rupees(priced.discount)}`} />
      )}

      <SectionHeader title={t('paymentMethod')} />
      <PaymentMethodList scope="order" value={method} onChange={setMethod} />

      <Card style={{ gap: spacing.sm }}>
        <KeyValue k={t('subtotal')} v={rupees(priced.subtotal)} />
        {priced.discount ? <KeyValue k={t('discount')} v={`− ${rupees(priced.discount)}`} /> : null}
        <KeyValue k={t('shipping')} v={priced.shipping ? rupees(priced.shipping) : t('free')} />
        <KeyValue k={t('total')} v={rupees(priced.total)} strong />
      </Card>
      <Notice icon="package-variant-closed" text="Sexual wellness products are shipped in plain, unbranded packaging." />

      {method ? (
        <PaymentSheet
          visible={paying}
          amount={priced.total}
          method={method}
          onClose={() => setPaying(false)}
          onSuccess={finish}
          onFailure={() => recordFailedPayment('order', priced.total, method)}
        />
      ) : null}
    </Screen>
  );
}
