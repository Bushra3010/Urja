import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DoctorAvatar, DoctorCard, NotificationButton } from '@/components/domain';
import { SideMenu } from '@/components/SideMenu';
import { Card, Icon, Row, Screen, SectionHeader } from '@/components/ui';
import { doctors } from '@/data/catalog';
import { brandImages } from '@/data/images';
import { isUpcoming } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, radius, spacing } from '@/theme';
import { formatDate, formatTime } from '@/utils/format';

const quickActions = [
  { icon: 'stethoscope', label: 'Doctors', href: '/doctors' },
  { icon: 'shopping-outline', label: 'Products', href: '/shop' },
  { icon: 'calendar-check-outline', label: 'My\nAppointments', href: '/appointments' },
  { icon: 'file-document-outline', label: 'Health\nRecords', href: '/records' },
] as const;

/** Speciality shortcuts: each opens the doctor list filtered by that keyword. */
const specialities = [
  { icon: 'heart-pulse', label: 'Sexology', q: 'Sexolog' },
  { icon: 'gender-male', label: 'Andrology', q: 'Androlog' },
  { icon: 'water-outline', label: 'Urology', q: 'Urolog' },
  { icon: 'gender-female', label: "Women's Health", q: 'Women' },
  { icon: 'spa-outline', label: 'Panchakarma', q: 'Panchakarma' },
  { icon: 'face-man-outline', label: 'Skin & Hair', q: 'Skin' },
] as const;

/** Featured doctors (with photos) lead the list. */
const FEATURED = ['d1', 'd4', 'd2', 'd6'];
const rank = (id: string) => (FEATURED.includes(id) ? FEATURED.indexOf(id) : FEATURED.length);

export default function Home() {
  const { user, appointments } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const ourDoctors = [...doctors].sort((a, b) => rank(a.id) - rank(b.id));
  const next = appointments.filter((a) => isUpcoming(a)).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  const nextDoctor = next && doctors.find((d) => d.id === next.doctorId);
  const firstName = user?.name?.split(' ')[0] || 'Guest';

  return (
    <Screen contentStyle={{ gap: spacing.lg }}>
      <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* Top bar */}
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityLabel="Open menu" onPress={() => setMenuOpen(true)} style={styles.menuBtn} hitSlop={8}>
          <Icon name="menu" size={28} />
        </Pressable>
        <Image source={brandImages.logoSmall} style={styles.topLogo} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
        <NotificationButton />
      </Row>

      {/* Greeting */}
      <View>
        <Text style={[font.body, { color: colors.textMuted }]}>नमस्कार,</Text>
        <Text style={styles.name}>{firstName}</Text>
        <Text style={[font.small, { color: colors.textMuted }]}>आपल्या आरोग्याची काळजी आमची जबाबदारी</Text>
      </View>

      {/* Search */}
      <Pressable onPress={() => router.push('/doctors')} style={styles.search} accessibilityRole="search" accessibilityLabel="Search doctors and specialities">
        <Icon name="magnify" size={22} color={colors.textMuted} />
        <Text style={[font.body, { color: colors.textFaint, flex: 1 }]} numberOfLines={1}>Search doctors, specialities…</Text>
      </Pressable>

      {/* Book consultation banner */}
      <Pressable onPress={() => router.push('/doctors')} accessibilityRole="button" accessibilityLabel="Book your consultation" style={styles.banner}>
        <View style={{ flex: 1, gap: spacing.sm, padding: spacing.lg }}>
          <Text style={styles.bannerTitle}>Book Your{'\n'}Consultation</Text>
          <Text style={[font.small, { color: 'rgba(255,255,255,0.9)' }]}>Online video or clinic visit with trusted Ayurvedic doctors</Text>
          <View style={styles.bannerBtn}>
            <Text style={[font.smallStrong, { color: colors.primary }]}>Book now</Text>
            <Icon name="arrow-right" size={16} color={colors.primary} />
          </View>
        </View>
        <Image source={brandImages.bannerDoctor} style={styles.bannerDoctor} resizeMode="cover" />
      </Pressable>

      {/* Quick actions */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {quickActions.map((q) => (
          <Pressable key={q.href} onPress={() => router.push(q.href)} style={styles.quick} accessibilityRole="button" accessibilityLabel={q.label.replace('\n', ' ')}>
            <View style={styles.quickIcon}>
              <Icon name={q.icon} size={26} color={colors.primary} />
            </View>
            <Text style={styles.quickLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </Row>

      {/* Upcoming appointment */}
      {next && nextDoctor ? (
        <Card onPress={() => router.push(`/appointment/${next.id}`)} style={{ borderColor: colors.primary }}>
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

      {/* Specialities */}
      <SectionHeader title="Consult by speciality" action="View all" onAction={() => router.push('/doctors')} />
      <View style={styles.grid}>
        {specialities.map((s) => (
          <Pressable
            key={s.label}
            onPress={() => router.push({ pathname: '/doctors', params: { q: s.q } })}
            style={({ pressed }) => [styles.spec, pressed && { backgroundColor: colors.surfaceMuted }]}
            accessibilityRole="button"
            accessibilityLabel={`${s.label} doctors`}
          >
            <Icon name={s.icon} size={26} color={colors.primary} />
            <Text style={[font.smallStrong, { textAlign: 'center' }]} numberOfLines={1}>{s.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Our doctors */}
      <SectionHeader title="Our Doctors" action="View all" onAction={() => router.push('/doctors')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {ourDoctors.map((d) => (
          <DoctorCard key={d.id} doctor={d} compact />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  menuBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  topLogo: { width: 130, height: 62 },
  name: { fontSize: 24, fontWeight: '800', fontFamily: ff('800'), color: colors.text, letterSpacing: -0.3 },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 48 },
  banner: { borderRadius: radius.xl, flexDirection: 'row', overflow: 'hidden', backgroundColor: colors.primary, height: 168 },
  bannerTitle: { color: '#fff', fontSize: 21, fontWeight: '800', fontFamily: ff('800'), lineHeight: 26 },
  bannerBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: '#fff', paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.sm, marginTop: 2 },
  bannerDoctor: { width: 118, height: '100%' },
  quick: { width: '24%', alignItems: 'center', gap: 6 },
  quickIcon: { width: 56, height: 56, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 12, fontWeight: '600', fontFamily: ff('600'), color: colors.text, textAlign: 'center', lineHeight: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  spec: { width: '31.5%', alignItems: 'center', gap: 6, paddingVertical: spacing.md, paddingHorizontal: 4, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  hList: { gap: spacing.md, paddingRight: spacing.lg, paddingVertical: 4 },
});
