import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DoctorAvatar, DoctorCard, NotificationButton, ProductCard } from '@/components/domain';
import { Badge, Card, Icon, Row, Screen, SectionHeader } from '@/components/ui';
import { doctors, healthTips, products } from '@/data/catalog';
import { brandImages } from '@/data/images';
import { useT } from '@/i18n';
import { isUpcoming } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, gradients, radius, spacing } from '@/theme';
import { formatDate, formatTime } from '@/utils/format';

const quickActions = [
  { icon: 'doctor', label: 'Doctors', href: '/doctors', bg: '#E8F0FE', fg: '#3B82F6' },
  { icon: 'shopping', label: 'Products', href: '/shop', bg: '#E4F3E8', fg: '#2BA84A' },
  { icon: 'calendar-check', label: 'My\nAppointments', href: '/appointments', bg: '#F3E8FB', fg: '#A855F7' },
  { icon: 'file-document-multiple', label: 'Health\nRecords', href: '/records', bg: '#FFF5D6', fg: '#F5A700' },
] as const;

/** Featured doctors (with photos) lead the list, in the order of the brand mockup. */
const FEATURED = ['d1', 'd4', 'd2', 'd6'];
const rank = (id: string) => (FEATURED.includes(id) ? FEATURED.indexOf(id) : FEATURED.length);

export default function Home() {
  const t = useT();
  const { user, appointments } = useApp();
  const ourDoctors = [...doctors].sort((a, b) => rank(a.id) - rank(b.id));
  const featured = products.filter((p) => p.tags.includes('bestseller') || p.isCombo).slice(0, 6);
  const next = appointments.filter((a) => isUpcoming(a)).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  const nextDoctor = next && doctors.find((d) => d.id === next.doctorId);
  const firstName = user?.name?.split(' ')[0] || 'Guest';

  return (
    <Screen contentStyle={{ gap: spacing.lg }}>
      {/* Top bar */}
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityLabel="Menu" onPress={() => router.push('/profile')} style={styles.menuBtn} hitSlop={8}>
          <Icon name="menu" size={28} />
        </Pressable>
        <Image source={brandImages.logoSmall} style={styles.topLogo} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
        <NotificationButton />
      </Row>

      {/* Greeting */}
      <View>
        <Text style={[font.body, { color: colors.textMuted }]}>नमस्कार,</Text>
        <Text style={styles.name}>{firstName} 👋</Text>
        <Text style={[font.small, { color: colors.textMuted }]}>आपल्या आरोग्याची काळजी आमची जबाबदारी</Text>
      </View>

      {/* Book consultation banner */}
      <Pressable onPress={() => router.push('/doctors')} accessibilityRole="button" accessibilityLabel="Book your consultation">
        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
          <View style={{ flex: 1, gap: spacing.sm, paddingVertical: spacing.lg, paddingLeft: spacing.lg }}>
            <Text style={styles.bannerTitle}>Book Your{'\n'}Consultation</Text>
            <Row gap={spacing.md}>
              <Text style={[font.small, { color: 'rgba(255,255,255,0.9)' }]}>Online or Offline</Text>
              <View style={styles.arrow}>
                <Icon name="arrow-right" size={20} color="#fff" />
              </View>
            </Row>
          </View>
          <View style={styles.bannerDoctorWrap}>
            <Image source={brandImages.bannerDoctor} style={styles.bannerDoctor} resizeMode="cover" />
            <LinearGradient colors={['#262A2E', 'rgba(38,42,46,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.bannerFade} pointerEvents="none" />
          </View>
        </LinearGradient>
      </Pressable>

      {/* Quick actions */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {quickActions.map((q) => (
          <Pressable key={q.href} onPress={() => router.push(q.href)} style={styles.quick} accessibilityRole="button">
            <View style={[styles.quickIcon, { backgroundColor: q.bg }]}>
              <Icon name={q.icon} size={28} color={q.fg} />
            </View>
            <Text style={styles.quickLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </Row>

      {/* Upcoming appointment */}
      {next && nextDoctor ? (
        <Card onPress={() => router.push(`/appointment/${next.id}`)} style={{ backgroundColor: colors.primaryLight, borderColor: colors.primaryLight }}>
          <Row>
            <DoctorAvatar doctor={nextDoctor} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={[font.tiny, { color: colors.primary }]}>UPCOMING APPOINTMENT</Text>
              <Text style={font.bodyStrong}>{nextDoctor.name}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{formatDate(next.date)} · {formatTime(next.time)}</Text>
            </View>
            <Icon name="chevron-right" size={22} color={colors.primary} />
          </Row>
        </Card>
      ) : null}

      {/* Our doctors */}
      <SectionHeader title="Our Doctors" action="View All →" onAction={() => router.push('/doctors')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {ourDoctors.map((d) => (
          <DoctorCard key={d.id} doctor={d} compact />
        ))}
      </ScrollView>

      {/* Offer banner */}
      <Pressable onPress={() => router.push('/shop')} accessibilityRole="button" accessibilityLabel="20% off on health products">
        <LinearGradient colors={['#FFE6A0', '#FFF6DA', '#EEF5D2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.promo}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.promoBig}>20% OFF</Text>
            <Text style={[font.bodyStrong, { color: '#3A3F43' }]}>on Health Products</Text>
            <View style={styles.shopNow}>
              <Text style={[font.smallStrong, { color: '#fff' }]}>Shop Now</Text>
              <Icon name="arrow-right" size={16} color="#fff" />
            </View>
          </View>
          <Image source={brandImages.promoBottles} style={styles.promoImg} resizeMode="contain" />
        </LinearGradient>
      </Pressable>

      {/* Popular products */}
      <SectionHeader title="Popular Products" action="View All →" onAction={() => router.push('/shop')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {featured.map((p) => (
          <ProductCard key={p.id} product={p} width={168} />
        ))}
      </ScrollView>

      {/* Wellness education */}
      <Card onPress={() => router.push('/wellness')} style={{ backgroundColor: '#F7E7F3', borderColor: '#EFD3E6' }}>
        <Row>
          <View style={[styles.tipIcon, { backgroundColor: colors.accent }]}>
            <Icon name="heart-pulse" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={font.bodyStrong}>{t('wellnessEducation')}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>Expert articles, myths vs facts & private enquiry</Text>
          </View>
          <Icon name="lock-outline" size={18} color={colors.textMuted} />
        </Row>
      </Card>

      {/* Health tips */}
      <SectionHeader title={t('healthTips')} action="View All →" onAction={() => router.push('/health')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {healthTips.slice(0, 4).map((tip) => (
          <Card key={tip.id} containerStyle={{ width: 230 }} style={{ gap: spacing.sm }} onPress={() => router.push('/health')}>
            <Row>
              <View style={[styles.tipIcon, { width: 36, height: 36, borderRadius: 18 }]}>
                <Icon name={tip.icon} size={18} color={colors.primary} />
              </View>
              <Badge label={tip.category.toUpperCase()} tone="success" />
            </Row>
            <Text style={font.bodyStrong}>{tip.title}</Text>
            <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={3}>{tip.body}</Text>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  menuBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  topLogo: { width: 130, height: 62 },
  name: { fontSize: 26, fontWeight: '800', fontFamily: ff('800'), color: colors.text, letterSpacing: -0.4 },
  banner: { borderRadius: radius.xl, flexDirection: 'row', overflow: 'hidden', height: 150 },
  bannerDoctorWrap: { width: 130, height: '100%', borderTopLeftRadius: 60, overflow: 'hidden', marginTop: spacing.md },
  bannerFade: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 34 },
  bannerTitle: { color: '#fff', fontSize: 21, fontWeight: '800', fontFamily: ff('800'), lineHeight: 26 },
  arrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  bannerDoctor: { width: '100%', height: '100%' },
  quick: { width: '24%', alignItems: 'center', gap: 6 },
  quickIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 12, fontWeight: '600', fontFamily: ff('600'), color: colors.text, textAlign: 'center', lineHeight: 15 },
  hList: { gap: spacing.md, paddingRight: spacing.lg, paddingVertical: 4 },
  promo: { borderRadius: radius.xl, flexDirection: 'row', alignItems: 'center', padding: spacing.lg, minHeight: 130, overflow: 'hidden' },
  promoBig: { fontSize: 30, fontWeight: '900', fontFamily: ff('900'), color: '#1A1C1E', letterSpacing: -0.5 },
  shopNow: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.pill, marginTop: spacing.sm },
  promoImg: { width: 130, height: 100, borderRadius: radius.md },
  tipIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
});
