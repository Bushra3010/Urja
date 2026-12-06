/** Store building blocks for the Products page: product card with offer line, buy actions. */
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { coupons } from '@/data/catalog';
import { productImage } from '@/data/images';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, spacing } from '@/theme';
import type { Coupon, Product } from '@/types';
import { discountPct, rupees } from '@/utils/format';
import { useRequireAuth } from './domain';
import { Button, Icon, Row } from './ui';

/** Best coupon a single unit of this product qualifies for, and the price after it. */
export function bestOffer(product: Product): { coupon: Coupon; price: number } | undefined {
  let best: { coupon: Coupon; price: number } | undefined;
  for (const c of coupons) {
    if (c.active === false || c.firstOrderOnly || product.price < c.minOrder) continue;
    let off = c.type === 'flat' ? c.value : Math.round((product.price * c.value) / 100);
    if (c.maxDiscount) off = Math.min(off, c.maxDiscount);
    const price = product.price - off;
    if (!best || price < best.price) best = { coupon: c, price };
  }
  return best;
}

export function StoreProductCard({ product, width }: { product: Product; width?: number | `${number}%` }) {
  const { wishlist, toggleWishlist, addToCart, cart } = useApp();
  const requireAuth = useRequireAuth();
  const inCart = cart.find((c) => c.productId === product.id)?.qty ?? 0;
  const liked = wishlist.includes(product.id);
  const off = discountPct(product.price, product.mrp);
  const offer = bestOffer(product);

  const buyNow = () =>
    requireAuth(
      () => router.push({ pathname: '/checkout', params: { buyNow: product.id, qty: '1', ...(offer ? { coupon: offer.coupon.code } : {}) } }),
      `/product/${product.id}`,
    );

  return (
    <View style={[styles.card, { width }]}>
      <Pressable onPress={() => router.push(`/product/${product.id}`)} accessibilityRole="button" accessibilityLabel={product.name} style={{ gap: 6 }}>
        <View style={styles.imageBox}>
          <Image source={productImage(product.id)} style={styles.image} resizeMode="contain" />
          {off ? (
            <View style={styles.offTag}>
              <Text style={[font.tiny, { color: '#fff' }]}>{off}% OFF</Text>
            </View>
          ) : null}
          <Pressable
            onPress={() => toggleWishlist(product.id)}
            accessibilityLabel={liked ? 'Remove from wishlist' : 'Add to wishlist'}
            style={styles.heart}
            hitSlop={8}
          >
            <Icon name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? colors.danger : colors.textMuted} />
          </Pressable>
        </View>

        <Row gap={4}>
          <Icon name="star" size={14} color={colors.accent} />
          <Text style={font.smallStrong}>{product.rating.toFixed(1)}</Text>
          <Text style={[font.small, { color: colors.textFaint }]}>({product.reviewCount.toLocaleString('en-IN')})</Text>
        </Row>
        <Text style={[font.bodyStrong, { minHeight: 40 }]} numberOfLines={2}>{product.name}</Text>
        <Row gap={6}>
          <Text style={styles.price}>{rupees(product.price)}</Text>
          {off ? <Text style={[font.small, styles.mrp]}>{rupees(product.mrp)}</Text> : null}
        </Row>
        <Text style={[font.smallStrong, { color: colors.success }]} numberOfLines={1}>
          {offer ? `Get @ ${rupees(offer.price)} | Code: ${offer.coupon.code}` : product.size}
        </Text>
      </Pressable>

      {product.inStock ? (
        <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
          <Button
            title={inCart ? `Go to cart (${inCart})` : 'Add to cart'}
            size="sm"
            variant="orangeOutline"
            onPress={() => (inCart ? router.push('/cart') : addToCart(product.id))}
          />
          <Button title="Buy Now" size="sm" variant="orange" onPress={buyNow} />
        </View>
      ) : (
        <View style={styles.soldOut}>
          <Text style={[font.smallStrong, { color: colors.textMuted }]}>Out of stock</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 4 },
  imageBox: { height: 150, borderRadius: radius.md, backgroundColor: '#F7F8F7', alignItems: 'center', justifyContent: 'center' },
  image: { width: '78%', height: '90%' },
  offTag: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.success, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  heart: { position: 'absolute', top: 6, right: 6, width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  price: { ...font.h3, fontSize: 18 },
  mrp: { color: colors.textFaint, textDecorationLine: 'line-through' },
  soldOut: { marginTop: spacing.xs, height: 40, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
});
