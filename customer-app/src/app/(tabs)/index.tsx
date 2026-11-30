import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CartButton, DoctorCard, NotificationButton, ProductCard } from '@/components/domain';
import { Badge, Card, Icon, Row, Screen, SectionHeader } from '@/components/ui';
import { categories, doctors, healthTips, latestUpdates, offers, products } from '@/data/catalog';
import { useT } from '@/i18n';
import { isAvailableToday, isUpcoming } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, font, gradients, radius, spacing } from '@/theme';
import { formatDate, formatTime } from '@/utils/format';

export default function Home() {
  const t = useT();
  const { user, appointments } = useApp();
  const availableToday = doctors.filter((d) => isAvailableToday(d).any);
  const featured = products.filter((p) => p.tags.includes('bestseller') || p.isCombo).slice(0, 6);
  const next = appointments.filter((a) => isUpcoming(a)).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  const nextDoctor = next && doctors.find((d) => d.id === next.doctorId);
  const firstName = user?.name?.split(' ')[0];

  return (
    <Screen>
      {/* Header */}
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={[font.small, { color: colors.textMuted }]}>{t('greeting')} 🙏</Text>
          <Text style={font.h2} numberOfLines={1}>{firstName || 'Welcome to URJA'}</Text>
        </View>
        <Row>
          <NotificationButton />
          <CartButton />
        </Row>
      </Row>

      {/* Search */}
      <Pressable onPress={() => router.push('/search')} style={styles.search} accessibilityRole="search">
        <Icon name="magnify" size={22} color={colors.textFaint} />
        <Text style={[font.body, { color: colors.textFaint, flex: 1 }]} numberOfLines={1}>{t('search')}</Text>
      </Pressable>

      {/* Upcoming appointment */}
      {next && nextDoctor ? (
        <Card onPress={() => router.push(`/appointment/${next.id}`)} style={{ backgroundColor: colors.primaryLight, borderColor: colors.primaryLight }}>
          <Row>
            <View style={styles.upIcon}>
              <Icon name={next.mode === 'online' ? 'video' : 'hospital-building'} size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[font.tiny, { color: colors.primary }]}>UPCOMING APPOINTMENT</Text>
              <Text style={font.bodyStrong}>{nextDoctor.name}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{formatDate(next.date)} · {formatTime(next.time)}</Text>
            </View>
            <Icon name="chevron-right" size={22} color={colors.primary} />
          </Row>
        </Card>
      ) : null}

      {/* Online / Offline quick actions */}
      <Row gap={spacing.md}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/doctors', params: { mode: 'online' } })}>
          <LinearGradient colors={gradients.hero} style={styles.quick}>
            <Icon name="video-outline" size={28} color={colors.accent} />
            <Text style={[font.bodyStrong, { color: '#fff' }]}>{t('consultOnline')}</Text>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.8)' }]}>{t('consultOnlineSub')}</Text>
          </LinearGradient>
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/doctors', params: { mode: 'offline' } })}>
          <LinearGradient colors={gradients.gold} style={styles.quick}>
            <Icon name="hospital-building" size={28} color="#fff" />
            <Text style={[font.bodyStrong, { color: '#fff' }]}>{t('visitClinic')}</Text>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.88)' }]}>{t('visitClinicSub')}</Text>
          </LinearGradient>
        </Pressable>
      </Row>

      {/* Doctors available today */}
      <SectionHeader title={t('doctorsAvailableToday')} action={t('seeAll')} onAction={() => router.push('/doctors')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {(availableToday.length ? availableToday : doctors).map((d) => (
          <DoctorCard key={d.id} doctor={d} compact />
        ))}
      </ScrollView>

      {/* Offers */}
      <SectionHeader title={t('specialOffers')} action={t('seeAll')} onAction={() => router.push('/offers')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {offers.map((o) => (
          <Pressable key={o.id} onPress={() => router.push('/offers')} style={[styles.offer, { backgroundColor: o.tint }]}>
            <Text style={[font.h3, { color: '#fff' }]}>{o.title}</Text>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.9)' }]}>{o.subtitle}</Text>
            {o.code ? (
              <View style={styles.code}>
                <Text style={[font.tiny, { color: '#fff', letterSpacing: 1.5 }]}>{o.code}</Text>
              </View>
            ) : null}
          </Pressable>
        ))}
      </ScrollView>

      {/* Categories */}
      <SectionHeader title={t('shopByCategory')} />
      <View style={styles.grid}>
        {categories.map((c) => (
          <Pressable key={c.id} style={styles.cat} onPress={() => router.push({ pathname: '/shop', params: { category: c.id } })}>
            <View style={[styles.catIcon, { backgroundColor: c.tint }]}>
              <Icon name={c.icon} size={26} color={colors.primary} />
            </View>
            <Text style={[font.small, { textAlign: 'center', fontWeight: '600' }]} numberOfLines={2}>{c.name}</Text>
          </Pressable>
        ))}
      </View>

      {/* Featured products */}
      <SectionHeader title={t('featuredProducts')} action={t('seeAll')} onAction={() => router.push('/shop')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {featured.map((p) => (
          <ProductCard key={p.id} product={p} width={170} />
        ))}
      </ScrollView>

      {/* Wellness education */}
      <Card onPress={() => router.push('/wellness')} style={{ backgroundColor: '#FBE8E6', borderColor: '#F5D5D1' }}>
        <Row>
          <View style={[styles.upIcon, { backgroundColor: '#C2493D' }]}>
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
      <SectionHeader title={t('healthTips')} action={t('seeAll')} onAction={() => router.push('/health')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {healthTips.slice(0, 4).map((tip) => (
          <Card key={tip.id} containerStyle={{ width: 240 }} style={{ gap: spacing.sm }} onPress={() => router.push('/health')}>
            <Row>
              <Icon name={tip.icon} size={22} color={colors.accent} />
              <Badge label={tip.category.toUpperCase()} tone="neutral" />
            </Row>
            <Text style={font.bodyStrong}>{tip.title}</Text>
            <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={3}>{tip.body}</Text>
          </Card>
        ))}
      </ScrollView>

      {/* Latest updates */}
      <SectionHeader title={t('latestUpdates')} />
      {latestUpdates.map((u) => (
        <Card key={u.id}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name={u.icon} size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={font.bodyStrong}>{u.title}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{u.body}</Text>
            </View>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 50 },
  quick: { borderRadius: radius.lg, padding: spacing.lg, gap: 4, minHeight: 128, justifyContent: 'flex-end' },
  hList: { gap: spacing.md, paddingRight: spacing.lg, paddingVertical: 2 },
  offer: { width: 260, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs, minHeight: 116 },
  code: { alignSelf: 'flex-start', marginTop: spacing.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.8)', borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  cat: { width: '31%', alignItems: 'center', gap: spacing.xs },
  catIcon: { width: '100%', aspectRatio: 1.25, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  upIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
