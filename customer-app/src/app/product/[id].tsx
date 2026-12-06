import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { CartButton, ProductArt, ProductCard, showMessage } from '@/components/domain';
import { bestOffer } from '@/components/store';
import { Badge, Button, Card, EmptyState, Header, Icon, Notice, Rating, Row, Screen, SectionHeader, Stepper } from '@/components/ui';
import { categories, products } from '@/data/catalog';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, spacing } from '@/theme';
import { discountPct, rupees } from '@/utils/format';

export default function ProductDetail() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addToCart, wishlist, toggleWishlist } = useApp();
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'about' | 'usage' | 'ingredients'>('about');
  const product = products.find((p) => p.id === id);

  if (!product) {
    return (
      <Screen>
        <Header title="Product" />
        <EmptyState icon="leaf-off" title="Product not found" />
      </Screen>
    );
  }

  const off = discountPct(product.price, product.mrp);
  const liked = wishlist.includes(product.id);
  const category = categories.find((c) => c.id === product.categoryId);
  const related = products.filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.tags.some((tg) => product.tags.includes(tg)))).slice(0, 6);
  const comboItems = product.comboItemIds?.map((cid) => products.find((p) => p.id === cid)).filter(Boolean) ?? [];
  const combos = products.filter((p) => p.isCombo && p.comboItemIds?.includes(product.id));

  return (
    <Screen
      footer={
        product.inStock ? (
          <Row gap={spacing.sm}>
            <Stepper value={qty} onChange={setQty} min={1} />
            <Button style={{ flex: 1 }} variant="orangeOutline" title={t('addToCart')} onPress={() => addToCart(product.id, qty)} />
            <Button
              style={{ flex: 1 }}
              variant="orange"
              title={t('buyNow')}
              onPress={() => {
                const offer = bestOffer(product);
                router.push({ pathname: '/checkout', params: { buyNow: product.id, qty: String(qty), ...(offer ? { coupon: offer.coupon.code } : {}) } });
              }}
            />
          </Row>
        ) : (
          <Button
            title="Out of stock — notify me"
            variant="outline"
            icon="bell-outline"
            onPress={() => showMessage('We will notify you', `You will get an SMS and app notification when ${product.name} is back in stock.`)}
          />
        )
      }
    >
      <Header
        title={category?.name ?? 'Product'}
        right={
          <Row>
            <Pressable onPress={() => toggleWishlist(product.id)} accessibilityLabel="Wishlist" hitSlop={8}>
              <Icon name={liked ? 'heart' : 'heart-outline'} size={24} color={liked ? colors.danger : colors.text} />
            </Pressable>
            <CartButton />
          </Row>
        }
      />

      <ProductArt product={product} height={230} iconSize={80} />

      <View style={{ gap: spacing.xs }}>
        <Row gap={6}>
          {product.tags.includes('bestseller') ? <Badge label="BESTSELLER" tone="gold" /> : null}
          {product.discreet ? <Badge label="DISCREET PACKAGING" tone="neutral" /> : null}
        </Row>
        <Text style={font.h1}>{product.name}</Text>
        <Text style={[font.body, { color: colors.textMuted }]}>{product.shortDescription} · {product.size}</Text>
        <Rating value={product.rating} count={product.reviewCount} />
        <Row style={{ marginTop: spacing.xs }}>
          <Text style={{ fontSize: 26, fontWeight: '800', fontFamily: ff('800'), color: colors.text }}>{rupees(product.price)}</Text>
          {off ? <Text style={[font.body, { color: colors.textFaint, textDecorationLine: 'line-through' }]}>MRP {rupees(product.mrp)}</Text> : null}
          {off ? <Badge label={`${off}% OFF`} tone="success" /> : null}
        </Row>
        <Text style={[font.small, { color: colors.textMuted }]}>Inclusive of all taxes · Free delivery above ₹499</Text>
      </View>

      <Card style={{ gap: spacing.sm }}>
        {product.benefits.map((b) => (
          <Row key={b}>
            <Icon name="check-circle" size={18} color={colors.success} />
            <Text style={font.body}>{b}</Text>
          </Row>
        ))}
      </Card>

      <Row>
        {(['about', 'usage', 'ingredients'] as const).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={{ paddingVertical: 6, borderBottomWidth: 2, borderBottomColor: tab === k ? colors.primary : 'transparent', marginRight: spacing.lg }}>
            <Text style={[font.bodyStrong, { color: tab === k ? colors.primary : colors.textMuted, textTransform: 'capitalize' }]}>{k}</Text>
          </Pressable>
        ))}
      </Row>
      <Text style={[font.body, { color: colors.textMuted, lineHeight: 22 }]}>
        {tab === 'about' ? product.description : tab === 'usage' ? product.usage : product.ingredients.join(', ')}
      </Text>
      <Notice icon="stethoscope" text="Ayurvedic medicines work best under medical guidance. Book a consultation if you have an existing condition." />

      {comboItems.length ? (
        <>
          <SectionHeader title="Included in this pack" />
          {comboItems.map((p) => p && (
            <Card key={p.id} onPress={() => router.push(`/product/${p.id}`)}>
              <Row>
                <Icon name={p.icon} size={22} color={colors.primary} />
                <Text style={[font.bodyStrong, { flex: 1 }]}>{p.name}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{rupees(p.price)}</Text>
              </Row>
            </Card>
          ))}
        </>
      ) : null}

      {combos.length ? (
        <>
          <SectionHeader title={t('comboOffers')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
            {combos.map((p) => <ProductCard key={p.id} product={p} width={170} />)}
          </ScrollView>
        </>
      ) : null}

      <SectionHeader title={t('reviews')} />
      <Card style={{ gap: spacing.md }}>
        <Row>
          <Text style={{ fontSize: 34, fontWeight: '800', fontFamily: ff('800') }}>{product.rating.toFixed(1)}</Text>
          <View>
            <Row gap={2}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Icon key={i} name={i <= Math.round(product.rating) ? 'star' : 'star-outline'} size={16} color={colors.accent} />
              ))}
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]}>{product.reviewCount} verified ratings</Text>
          </View>
        </Row>
        {product.reviews.map((r) => (
          <View key={r.id} style={{ gap: 2, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={font.smallStrong}>{r.author}</Text>
              <Rating value={r.rating} />
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]}>{r.comment}</Text>
          </View>
        ))}
        {!product.reviews.length ? <Text style={[font.small, { color: colors.textMuted }]}>No written reviews yet.</Text> : null}
      </Card>

      {related.length ? (
        <>
          <SectionHeader title={t('relatedProducts')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
            {related.map((p) => <ProductCard key={p.id} product={p} width={170} />)}
          </ScrollView>
        </>
      ) : null}
    </Screen>
  );
}
