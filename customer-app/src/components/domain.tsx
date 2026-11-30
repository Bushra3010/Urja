/** Domain-specific building blocks: doctor & product cards, cart button, auth gate. */
import { router, usePathname } from 'expo-router';
import React, { useCallback } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { clinics } from '@/data/catalog';
import { useT } from '@/i18n';
import { isAvailableToday } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, spacing } from '@/theme';
import type { Doctor, Product } from '@/types';
import { discountPct, initials, rupees } from '@/utils/format';
import { Avatar, Badge, Button, Card, Icon, Rating, Row } from './ui';

export function DoctorCard({ doctor, compact }: { doctor: Doctor; compact?: boolean }) {
  const t = useT();
  const today = isAvailableToday(doctor);
  const cityNames = [...new Set(doctor.schedules.map((s) => clinics.find((c) => c.id === s.clinicId)?.cityId))].filter(Boolean);
  const minFee = Math.min(...[doctor.offlineAvailable ? doctor.fees.offline : Infinity, doctor.onlineAvailable ? doctor.fees.online : Infinity]);

  if (compact) {
    return (
      <Card onPress={() => router.push(`/doctor/${doctor.id}`)} containerStyle={{ width: 210 }} style={{ gap: spacing.sm }}>
        <Row>
          <Avatar label={initials(doctor.name)} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={font.bodyStrong} numberOfLines={1}>{doctor.name}</Text>
            <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{doctor.specialization}</Text>
          </View>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Rating value={doctor.rating} />
          <Text style={[font.smallStrong, { color: colors.primary }]}>{rupees(minFee)}</Text>
        </Row>
        <Row gap={6}>
          {today.online ? <Badge label={t('online').toUpperCase()} tone="info" /> : null}
          {today.offline ? <Badge label={t('offline').toUpperCase()} tone="gold" /> : null}
        </Row>
      </Card>
    );
  }

  return (
    <Card onPress={() => router.push(`/doctor/${doctor.id}`)} style={{ gap: spacing.md }}>
      <Row gap={spacing.md} style={{ alignItems: 'flex-start' }}>
        <Avatar label={initials(doctor.name)} size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={font.h3}>{doctor.name}</Text>
          <Text style={[font.small, { color: colors.primary, fontWeight: '600' }]}>{doctor.specialization}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{doctor.qualification} · {doctor.experienceYears} {t('yrsExp')}</Text>
          <Row gap={spacing.md} style={{ marginTop: 4 }}>
            <Rating value={doctor.rating} count={doctor.reviewCount} />
            {cityNames.length ? (
              <Row gap={3}>
                <Icon name="map-marker-outline" size={14} color={colors.textMuted} />
                <Text style={[font.small, { color: colors.textMuted, textTransform: 'capitalize' }]}>{cityNames.join(', ')}</Text>
              </Row>
            ) : null}
          </Row>
        </View>
      </Row>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        {doctor.onlineAvailable ? <Badge label={`${t('online')} · ${rupees(doctor.fees.online)}`} tone="info" /> : null}
        {doctor.offlineAvailable ? <Badge label={`${t('offline')} · ${rupees(doctor.fees.offline)}`} tone="gold" /> : null}
        {today.any ? <Badge label="Available today" tone="success" /> : null}
      </Row>
      <Button title={t('bookNow')} size="sm" icon="calendar-check" onPress={() => router.push(`/book/${doctor.id}`)} />
    </Card>
  );
}

export function ProductArt({ product, height = 120, iconSize = 46 }: { product: Product; height?: number; iconSize?: number }) {
  return (
    <View style={{ height, backgroundColor: product.tint, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' }}>
      <View style={styles.artRing}>
        <Icon name={product.icon} size={iconSize} color={colors.primary} />
      </View>
      {product.isCombo ? <Badge label="COMBO" tone="gold" style={{ position: 'absolute', top: 8, left: 8 }} /> : null}
    </View>
  );
}

export function ProductCard({ product, width }: { product: Product; width?: number | `${number}%` }) {
  const t = useT();
  const { wishlist, toggleWishlist, addToCart, cart } = useApp();
  const inCart = cart.find((c) => c.productId === product.id)?.qty ?? 0;
  const off = discountPct(product.price, product.mrp);
  const liked = wishlist.includes(product.id);
  return (
    <Card onPress={() => router.push(`/product/${product.id}`)} containerStyle={{ width }} style={{ padding: spacing.sm, gap: spacing.sm }} padded={false}>
      <View>
        <ProductArt product={product} />
        <Pressable
          accessibilityLabel={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          onPress={() => toggleWishlist(product.id)}
          style={styles.heart}
          hitSlop={8}
        >
          <Icon name={liked ? 'heart' : 'heart-outline'} size={18} color={liked ? colors.danger : colors.textMuted} />
        </Pressable>
      </View>
      <View style={{ gap: 2, paddingHorizontal: 2 }}>
        <Text style={font.smallStrong} numberOfLines={2}>{product.name}</Text>
        <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{product.shortDescription}</Text>
        <Rating value={product.rating} count={product.reviewCount} />
        <Row gap={6} style={{ marginTop: 2 }}>
          <Text style={font.bodyStrong}>{rupees(product.price)}</Text>
          {off ? <Text style={[font.small, styles.mrp]}>{rupees(product.mrp)}</Text> : null}
          {off ? <Text style={[font.tiny, { color: colors.success }]}>{off}% off</Text> : null}
        </Row>
      </View>
      {product.inStock ? (
        <Button
          title={inCart ? `In cart · ${inCart}` : t('addToCart')}
          size="sm"
          variant={inCart ? 'primary' : 'secondary'}
          icon={inCart ? 'cart-check' : 'cart-plus'}
          onPress={() => addToCart(product.id)}
          accessibilityHint="Adds one more to your cart"
        />
      ) : (
        <Button title="Out of stock" size="sm" variant="ghost" disabled />
      )}
    </Card>
  );
}

export function CartButton() {
  const { cartCount } = useApp();
  return (
    <Pressable accessibilityLabel={`Cart, ${cartCount} items`} onPress={() => router.push('/cart')} style={styles.roundBtn} hitSlop={6}>
      <Icon name="cart-outline" size={22} />
      {cartCount ? (
        <View style={styles.dot}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{cartCount}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function NotificationButton() {
  const { unreadCount } = useApp();
  return (
    <Pressable accessibilityLabel="Notifications" onPress={() => router.push('/notifications')} style={styles.roundBtn} hitSlop={6}>
      <Icon name="bell-outline" size={22} />
      {unreadCount ? <View style={[styles.dot, { minWidth: 10, height: 10, top: 8, right: 9 }]} /> : null}
    </Pressable>
  );
}

/** Cross-platform confirm dialog (Alert.alert has no buttons on web). */
export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'No', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

export function showMessage(title: string, message?: string) {
  if (Platform.OS === 'web') globalThis.alert?.(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}

/** Guest users can browse freely; protected actions route them to login first. */
export function useRequireAuth() {
  const { user } = useApp();
  const pathname = usePathname();
  return useCallback(
    (action: () => void, next: string = pathname) => {
      if (user) action();
      else router.push({ pathname: '/login', params: { next } });
    },
    [user, pathname],
  );
}

/** Leave the auth flow and go back to where the user was (or Home). */
export function finishAuth(next?: string) {
  if (router.canDismiss()) router.dismissAll();
  router.replace((next && next.startsWith('/') && !next.startsWith('/login') ? next : '/') as never);
}

const styles = StyleSheet.create({
  artRing: { width: 74, height: 74, borderRadius: 37, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  mrp: { color: colors.textFaint, textDecorationLine: 'line-through' },
  roundBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
