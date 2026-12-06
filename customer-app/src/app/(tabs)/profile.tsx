import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { confirmAction } from '@/components/domain';
import { Avatar, Badge, Button, Header, Icon, Screen } from '@/components/ui';
import { brandImages } from '@/data/images';
import { languages, useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, radius, spacing } from '@/theme';
import { initials } from '@/utils/format';

type Item = { icon: string; tint: string; title: string; href: Parameters<typeof router.push>[0]; badge?: string; sub?: string };

export default function Profile() {
  const t = useT();
  const { user, signOut, language, loyaltyPoints, unreadCount } = useApp();

  const main: Item[] = [
    { icon: 'calendar-month', tint: colors.primary, title: t('myAppointments'), href: '/appointments' },
    { icon: 'cart', tint: colors.primary, title: t('myOrders'), href: '/orders' },
    { icon: 'file-document-outline', tint: colors.primary, title: t('medicalRecords'), href: '/records' },
    { icon: 'prescription', tint: colors.primary, title: 'Prescription', href: { pathname: '/records', params: { type: 'prescription' } } },
    { icon: 'map-marker', tint: colors.primary, title: t('savedAddresses'), href: '/addresses' },
    { icon: 'bell', tint: colors.primary, title: 'Notification Settings', href: '/notifications', badge: unreadCount ? String(unreadCount) : undefined },
    { icon: 'gift-outline', tint: colors.primary, title: 'Refer & Earn', href: '/offers', sub: loyaltyPoints ? `${loyaltyPoints} points` : undefined },
    { icon: 'help-circle-outline', tint: colors.primary, title: t('helpSupport'), href: '/support' },
    { icon: 'information-outline', tint: colors.primary, title: 'About App', href: '/privacy' },
  ];
  const more: Item[] = [
    { icon: 'heart-outline', tint: colors.danger, title: t('wishlist'), href: '/wishlist' },
    { icon: 'account-group-outline', tint: colors.primary, title: t('familyMembers'), href: '/family' },
    { icon: 'receipt-text-outline', tint: colors.primary, title: t('paymentHistory'), href: '/payment-history' },
    { icon: 'spa-outline', tint: colors.primary, title: t('healthWellness'), href: '/health' },
    { icon: 'translate', tint: colors.primary, title: t('language'), href: '/language', sub: languages.find((l) => l.code === language)?.native },
  ];

  return (
    <Screen>
      <Header
        title="My Profile"
        right={
          <Pressable accessibilityLabel="Settings" onPress={() => router.push('/privacy')} hitSlop={8}>
            <Icon name="cog-outline" size={24} />
          </Pressable>
        }
      />

      <View style={styles.profile}>
        {user ? (
          <Avatar label={initials(user.name || 'U')} size={84} source={brandImages.user} />
        ) : (
          <Avatar label="G" size={84} />
        )}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name} numberOfLines={1}>{user ? user.name || 'URJA member' : t('guestUser')}</Text>
          <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>
            {user ? user.email || (user.phone ? `+91 ${user.phone}` : '') : 'Log in to book & order'}
          </Text>
          <Pressable onPress={() => router.push(user ? '/edit-profile' : '/login')} style={styles.edit}>
            <Text style={[font.smallStrong, { color: colors.primary }]}>{user ? 'Edit Profile' : `${t('login')} / ${t('createAccount')}`}</Text>
            <Icon name="arrow-right" size={16} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      <Menu items={main} />
      <Menu items={more} />

      {user ? (
        <Button variant="danger" icon="logout" title={t('logout')} onPress={() => confirmAction(t('logout'), 'You can log back in anytime with OTP.', t('logout'), signOut)} />
      ) : null}
      <Text style={[font.tiny, { color: colors.textFaint, textAlign: 'center' }]}>URJA Ayurved Center · v1.0.0</Text>
    </Screen>
  );
}

function Menu({ items }: { items: Item[] }) {
  return (
    <View style={styles.menu}>
      {items.map((it, i) => (
        <Pressable
          key={it.title}
          onPress={() => router.push(it.href)}
          style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && { backgroundColor: colors.surfaceMuted }]}
          accessibilityRole="button"
        >
          <Icon name={it.icon} size={22} color={it.tint} />
          <View style={{ flex: 1 }}>
            <Text style={font.body}>{it.title}</Text>
            {it.sub ? <Text style={[font.small, { color: colors.textMuted }]}>{it.sub}</Text> : null}
          </View>
          {it.badge ? <Badge label={it.badge} tone="gold" /> : null}
          <Icon name="chevron-right" size={22} color={colors.text} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: '#EEEFED', boxShadow: '0 4px 14px rgba(20, 22, 24, 0.05)' },
  name: { fontSize: 20, fontWeight: '800', fontFamily: ff('800'), color: colors.text },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: colors.primaryLight, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, marginTop: 2 },
  menu: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: '#EEEFED', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14, paddingHorizontal: spacing.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
