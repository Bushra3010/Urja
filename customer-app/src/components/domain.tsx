/** Domain-specific building blocks: doctor & product cards, cart button, auth gate. */
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import React, { useCallback } from 'react';
import { Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { clinics } from '@/data/catalog';
import { doctorPhoto, productImage } from '@/data/images';
import { useT } from '@/i18n';
import { isAvailableToday } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, gradients, pastels, radius, spacing } from '@/theme';
import type { Doctor, Product } from '@/types';
import { discountPct, initials, rupees } from '@/utils/format';
import { Avatar, Badge, Card, Icon, Rating, Row } from './ui';

export function DoctorCard({ doctor, compact }: { doctor: Doctor; compact?: boolean }) {
  const t = useT();
  const today = isAvailableToday(doctor);
  const cityNames = [...new Set(doctor.schedules.map((s) => clinics.find((c) => c.id === s.clinicId)?.cityId))].filter(Boolean);

  if (compact) {
    return (
      <Pressable
        onPress={() => router.push(`/doctor/${doctor.id}`)}
        style={({ pressed }) => [styles.pastel, { backgroundColor: pastelFor(doctor.id) }, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel={doctor.name}
      >
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <DoctorAvatar doctor={doctor} size={52} />
            {today.any ? <View style={styles.onlineDot} /> : null}
          </View>
          <View style={styles.rateChip}>
            <Icon name="star" size={12} color={colors.accent} />
            <Text style={[font.tiny, { color: colors.text }]}>{doctor.rating.toFixed(1)}</Text>
          </View>
        </Row>
        <Text style={[font.smallStrong, { marginTop: spacing.sm }]} numberOfLines={1}>{doctor.name.split(' ').slice(0, 2).join(' ')}</Text>
        <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '500', fontFamily: ff('500') }]} numberOfLines={1}>{doctor.specialization.split(' & ')[0]}</Text>
        <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '500', fontFamily: ff('500') }]}>{doctor.experienceYears}+ {t('yrsExp')}</Text>
      </Pressable>
    );
  }

  return (
    <Card onPress={() => router.push(`/doctor/${doctor.id}`)} style={{ gap: spacing.md }}>
      <Row gap={spacing.md} style={{ alignItems: 'flex-start' }}>
        <DoctorAvatar doctor={doctor} size={68} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={font.h3}>{doctor.name}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{doctor.specialization}</Text>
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
      <BookNow onPress={() => router.push(`/book/${doctor.id}`)} label={t('bookNow')} />
    </Card>
  );
}

/** Pastel card tint per doctor, cycling like the style reference. */
export function pastelFor(id: string) {
  const n = Number(id.replace(/\D/g, '')) || 1;
  return pastels[(n - 1) % pastels.length];
}

/** Grey "Book Now" pill with the lime arrow button from the style reference. */
export function BookNow({ onPress, label = 'Book Now' }: { onPress: () => void; label?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.bookRow, pressed && { opacity: 0.85 }]}>
      <View style={styles.bookPill}>
        <Text style={[font.bodyStrong, { color: colors.text }]}>{label}</Text>
      </View>
      <LinearGradient colors={gradients.lime} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.arrow}>
        <Icon name="arrow-top-right" size={22} color="#fff" />
      </LinearGradient>
    </Pressable>
  );
}

/** Round doctor photo, or initials when the doctor has no photo yet. */
export function DoctorAvatar({ doctor, size = 56 }: { doctor: Doctor; size?: number }) {
  return <Avatar label={initials(doctor.name)} size={size} source={doctorPhoto(doctor.id)} />;
}

export function ProductArt({ product, height = 120 }: { product: Product; height?: number; iconSize?: number }) {
  return (
    <View style={{ height, backgroundColor: '#F4F5F3', borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Image source={productImage(product.id)} style={{ width: '82%', height: '92%' }} resizeMode="contain" />
      {product.isCombo ? <Badge label="COMBO" tone="gold" style={{ position: 'absolute', top: 8, left: 8 }} /> : null}
    </View>
  );
}

export function ProductCard({ product, width }: { product: Product; width?: number | `${number}%` }) {
  const { wishlist, toggleWishlist, addToCart, cart } = useApp();
  const inCart = cart.find((c) => c.productId === product.id)?.qty ?? 0;
  const off = discountPct(product.price, product.mrp);
  const liked = wishlist.includes(product.id);
  return (
    <Card onPress={() => router.push(`/product/${product.id}`)} containerStyle={{ width }} style={{ padding: spacing.sm, gap: spacing.sm }} padded={false}>
      <View>
        <ProductArt product={product} height={128} />
        <Pressable
          accessibilityLabel={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          onPress={() => toggleWishlist(product.id)}
          style={styles.heart}
          hitSlop={8}
        >
          <Icon name={liked ? 'heart' : 'heart-outline'} size={17} color={liked ? colors.danger : colors.textMuted} />
        </Pressable>
      </View>
      <View style={{ gap: 2, paddingHorizontal: 4 }}>
        <Text style={font.bodyStrong} numberOfLines={1}>{product.name}</Text>
        <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{product.shortDescription}</Text>
        <Rating value={product.rating} count={product.reviewCount} />
        <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
          <Row gap={5} style={{ flexShrink: 1 }}>
            <Text style={font.bodyStrong}>{rupees(product.price)}</Text>
            {off ? <Text style={[font.small, styles.mrp]} numberOfLines={1}>{rupees(product.mrp)}</Text> : null}
          </Row>
          {product.inStock ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={inCart ? `In cart, ${inCart}. Add one more` : 'Add to cart'}
              onPress={() => addToCart(product.id)}
              style={styles.plus}
              hitSlop={6}
            >
              {inCart ? <Text style={{ color: '#fff', fontWeight: '700', fontFamily: ff('700'), fontSize: 13 }}>{inCart}</Text> : <Icon name="plus" size={20} color="#fff" />}
            </Pressable>
          ) : (
            <Text style={[font.tiny, { color: colors.danger }]}>SOLD OUT</Text>
          )}
        </Row>
      </View>
    </Card>
  );
}

export function CartButton() {
  const { cartCount } = useApp();
  return (
    <Pressable accessibilityLabel={`Cart, ${cartCount} items`} onPress={() => router.push('/cart')} style={styles.roundBtn} hitSlop={6}>
      <Icon name="cart-outline" size={26} />
      {cartCount ? (
        <View style={styles.dot}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700', fontFamily: ff('700') }}>{cartCount}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function NotificationButton() {
  const { unreadCount } = useApp();
  return (
    <Pressable accessibilityLabel="Notifications" onPress={() => router.push('/notifications')} style={styles.roundBtn} hitSlop={6}>
      <Icon name="bell-outline" size={26} />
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
  plus: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  pastel: { width: 136, padding: spacing.md, borderRadius: radius.lg, gap: 2 },
  rateChip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#fff', paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.pill },
  bookRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bookPill: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  arrow: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: '#2FBF55', borderWidth: 2, borderColor: '#fff' },
  heart: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  mrp: { color: colors.textFaint, textDecorationLine: 'line-through' },
  roundBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
