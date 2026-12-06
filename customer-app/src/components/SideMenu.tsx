/**
 * Left side menu opened from the Home "menu" button.
 * Holds secondary destinations (Help Videos, health tips, support...) so Home stays focused on doctors.
 */
import { router } from 'expo-router';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brandImages } from '@/data/images';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, radius, spacing } from '@/theme';
import { initials } from '@/utils/format';
import { Avatar, Icon } from './ui';

type Item = { icon: string; label: string; href: Parameters<typeof router.push>[0]; highlight?: boolean };

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: 'Consultations',
    items: [
      { icon: 'stethoscope', label: 'Find Doctors', href: '/doctors' },
      { icon: 'calendar-check-outline', label: 'My Appointments', href: '/appointments' },
      { icon: 'file-document-outline', label: 'Health Records', href: '/records' },
    ],
  },
  {
    title: 'Store',
    items: [
      { icon: 'shopping-outline', label: 'Products', href: '/shop' },
      { icon: 'package-variant-closed', label: 'My Orders', href: '/orders' },
      { icon: 'ticket-percent-outline', label: 'Offers', href: '/offers' },
    ],
  },
  {
    title: 'Learn & Help',
    items: [
      { icon: 'play-circle-outline', label: 'Help Videos', href: '/help-videos', highlight: true },
      { icon: 'leaf', label: 'Health Tips', href: '/health' },
      { icon: 'book-open-variant', label: 'Wellness & Education', href: '/wellness' },
      { icon: 'lifebuoy', label: 'Help & Support', href: '/support' },
    ],
  },
];

export function SideMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user } = useApp();

  const go = (href: Item['href']) => {
    onClose();
    router.push(href);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <SafeAreaView edges={['top', 'bottom']} style={styles.panel}>
          <View style={styles.head}>
            <Image source={brandImages.logoSmall} style={styles.logo} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
            <Pressable onPress={onClose} accessibilityLabel="Close menu" hitSlop={10} style={styles.close}>
              <Icon name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>

          <Pressable onPress={() => go(user ? '/profile' : '/login')} style={styles.user} accessibilityRole="button">
            <Avatar label={user ? initials(user.name || 'U') : 'G'} size={46} source={user ? brandImages.user : undefined} />
            <View style={{ flex: 1 }}>
              <Text style={font.bodyStrong} numberOfLines={1}>{user ? user.name || 'URJA member' : 'Guest'}</Text>
              <Text style={[font.small, { color: colors.primary }]}>{user ? 'View profile' : 'Log in / Sign up'}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={colors.textFaint} />
          </Pressable>

          <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }} showsVerticalScrollIndicator={false}>
            {SECTIONS.map((sec) => (
              <View key={sec.title} style={{ marginTop: spacing.lg }}>
                <Text style={styles.sectionTitle}>{sec.title.toUpperCase()}</Text>
                {sec.items.map((it) => (
                  <Pressable
                    key={it.label}
                    onPress={() => go(it.href)}
                    style={({ pressed }) => [styles.item, it.highlight && styles.itemHighlight, pressed && { backgroundColor: colors.surfaceMuted }]}
                    accessibilityRole="button"
                  >
                    <Icon name={it.icon} size={22} color={colors.primary} />
                    <Text style={[font.body, { flex: 1, color: colors.text }, it.highlight && { fontWeight: '700', fontFamily: ff('700') }]}>{it.label}</Text>
                    {it.highlight ? <Text style={styles.newTag}>NEW</Text> : <Icon name="chevron-right" size={18} color={colors.textFaint} />}
                  </Pressable>
                ))}
              </View>
            ))}
          </ScrollView>
          <Text style={[font.tiny, { color: colors.textFaint, textAlign: 'center' }]}>URJA Ayurved Center · v1.0</Text>
        </SafeAreaView>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close menu" />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  panel: { width: '82%', maxWidth: 340, backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  scrim: { flex: 1, backgroundColor: colors.overlay },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 120, height: 56 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  user: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginTop: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.primaryLight },
  sectionTitle: { ...font.tiny, color: colors.textFaint, marginBottom: spacing.xs, marginLeft: spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12, paddingHorizontal: spacing.sm, borderRadius: radius.md },
  itemHighlight: { backgroundColor: colors.accentLight },
  newTag: { ...font.tiny, color: '#fff', backgroundColor: colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
});
