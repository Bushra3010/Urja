import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Badge, Button, Card, Divider, EmptyState, Header, Icon, Row, Screen } from '@/components/ui';
import { cities, clinics, doctors } from '@/data/catalog';
import { doctorHero } from '@/data/images';
import { useT } from '@/i18n';
import { availableDates } from '@/services/scheduling';
import { colors, ff, font, gradients, radius, spacing } from '@/theme';
import type { Doctor } from '@/types';
import { openMaps } from '@/utils/maps';
import { dayShort, formatDate, formatTime, initials, rupees } from '@/utils/format';

type Tab = 'about' | 'specialization' | 'reviews';
type Mode = 'online' | 'offline';

export default function DoctorProfile() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const doctor = doctors.find((d) => d.id === id);
  const [tab, setTab] = useState<Tab>('about');
  const [mode, setMode] = useState<Mode>();

  if (!doctor) {
    return (
      <Screen>
        <Header title="Doctor" />
        <EmptyState icon="doctor" title="Doctor not found" />
      </Screen>
    );
  }

  const selected: Mode = mode ?? (doctor.onlineAvailable ? 'online' : 'offline');
  const hero = doctorHero(doctor.id);
  const fee = selected === 'online' ? doctor.fees.online : doctor.fees.offline;
  const reviews = doctor.reviewCount >= 1000 ? `${(doctor.reviewCount / 1000).toFixed(1)}k` : String(doctor.reviewCount);

  const share = () => {
    const message = `${doctor.name}, ${doctor.specialization} at URJA Ayurved Center`;
    if (Platform.OS === 'web') globalThis.navigator?.share?.({ title: doctor.name, text: message }).catch(() => {});
    else Share.share({ message }).catch(() => {});
  };

  return (
    <Screen
      edges={[]}
      contentStyle={{ padding: 0, gap: 0 }}
      footer={
        <Button
          title={`Book Appointment · ${rupees(fee)}`}
          onPress={() => router.push({ pathname: '/book/[doctorId]', params: { doctorId: doctor.id, mode: selected } })}
        />
      }
    >
      {/* Hero */}
      <View style={styles.hero}>
        {hero ? (
          <>
            <Image source={hero} style={styles.heroImg} resizeMode="cover" />
            <LinearGradient colors={['rgba(243,244,242,0.95)', 'rgba(243,244,242,0)']} style={styles.heroShade} pointerEvents="none" />
          </>
        ) : (
          <LinearGradient colors={gradients.hero} style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <Avatar label={initials(doctor.name)} size={120} tint="rgba(255,255,255,0.18)" color="#fff" />
          </LinearGradient>
        )}
        <Row style={[styles.heroBar, { top: insets.top + spacing.sm }]}>
          <Pressable accessibilityLabel="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.roundBtn}>
            <Icon name="arrow-left" size={22} />
          </Pressable>
          <Pressable accessibilityLabel="Share doctor profile" onPress={share} style={styles.roundBtn}>
            <Icon name="share-variant-outline" size={20} />
          </Pressable>
        </Row>
      </View>

      {/* Sheet */}
      <View style={styles.sheet}>
        <Row gap={6}>
          <Text style={styles.name} numberOfLines={1}>{doctor.name}</Text>
          <Icon name="check-decagram" size={22} color={colors.primary} />
        </Row>
        <Text style={[font.body, { color: colors.textMuted }]}>{doctor.specialization}</Text>
        <Row gap={spacing.lg}>
          <Row gap={4}>
            <Icon name="star" size={16} color={colors.accent} />
            <Text style={font.smallStrong}>{doctor.rating.toFixed(1)}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>({reviews} Reviews)</Text>
          </Row>
          <Text style={[font.small, { color: colors.textMuted }]}>{doctor.experienceYears}+ Years Experience</Text>
        </Row>

        <Row gap={spacing.md} style={{ marginTop: spacing.sm }}>
          <View style={[styles.stat, { backgroundColor: colors.primaryLight }]}>
            <View style={[styles.statIcon, { backgroundColor: '#fff' }]}>
              <View style={[styles.dot, { backgroundColor: doctor.onlineAvailable ? '#2FBF55' : colors.textFaint }]} />
            </View>
            <Text style={[font.smallStrong, { color: colors.primaryDark }]}>{doctor.onlineAvailable ? 'Online\nAvailable' : 'Clinic\nonly'}</Text>
          </View>
          <View style={[styles.stat, { backgroundColor: colors.surfaceMuted }]}>
            <View style={[styles.statIcon, { backgroundColor: colors.primaryLight }]}>
              <Icon name="cash-multiple" size={18} color={colors.primary} />
            </View>
            <View>
              <Text style={[font.small, { color: colors.textMuted }]}>Fees</Text>
              <Text style={font.h3}>{rupees(fee)}</Text>
            </View>
          </View>
        </Row>

        {/* Tabs */}
        <Row style={styles.tabs} gap={0}>
          {(['about', 'specialization', 'reviews'] as Tab[]).map((k) => (
            <Pressable key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabActive]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
              <Text style={[font.smallStrong, { color: tab === k ? colors.primary : colors.textMuted, textTransform: 'capitalize' }]}>{k}</Text>
            </Pressable>
          ))}
        </Row>

        {tab === 'about' ? <Text style={[font.body, { color: colors.textMuted, lineHeight: 22 }]}>{doctor.about}</Text> : null}
        {tab === 'specialization' ? <Specialization doctor={doctor} /> : null}
        {tab === 'reviews' ? <Reviews doctor={doctor} /> : null}

        {/* Consultation type */}
        <Text style={[font.h3, { marginTop: spacing.md }]}>Consultation Type</Text>
        <Row gap={spacing.md}>
          <TypeCard
            icon="video-outline"
            title={t('online')}
            sub="Video / Chat"
            active={selected === 'online'}
            disabled={!doctor.onlineAvailable}
            onPress={() => setMode('online')}
          />
          <TypeCard
            icon="hospital-building"
            title="Clinic Visit"
            sub="Offline"
            active={selected === 'offline'}
            disabled={!doctor.offlineAvailable}
            onPress={() => setMode('offline')}
          />
        </Row>

        {selected === 'offline' ? <ClinicList doctor={doctor} /> : <OnlineHours doctor={doctor} />}
      </View>
    </Screen>
  );
}

function TypeCard({ icon, title, sub, active, disabled, onPress }: { icon: string; title: string; sub: string; active: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: active, disabled }}
      style={[styles.type, active && styles.typeActive, disabled && { opacity: 0.4 }]}
    >
      <Icon name={icon} size={26} color={active ? colors.primary : colors.info} />
      <Text style={font.smallStrong}>
        {title} <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '500', fontFamily: ff('500') }]}>({sub})</Text>
      </Text>
    </Pressable>
  );
}

function OnlineHours({ doctor }: { doctor: Doctor }) {
  if (!doctor.onlineSchedule) return null;
  const next = availableDates(doctor, 'online')[0];
  return (
    <Card style={{ gap: 6 }}>
      <Row>
        <Icon name="clock-outline" size={18} color={colors.primary} />
        <Text style={font.smallStrong}>
          {doctor.onlineSchedule.days.map(dayShort).join(', ')} · {formatTime(doctor.onlineSchedule.start)} – {formatTime(doctor.onlineSchedule.end)}
        </Text>
      </Row>
      {next ? <Text style={[font.small, { color: colors.success }]}>Next available: {formatDate(next)}</Text> : null}
    </Card>
  );
}

function ClinicList({ doctor }: { doctor: Doctor }) {
  const t = useT();
  return (
    <>
      {doctor.schedules.map((s) => {
        const clinic = clinics.find((c) => c.id === s.clinicId);
        if (!clinic) return null;
        const city = cities.find((c) => c.id === clinic.cityId);
        return (
          <Card key={s.clinicId} style={{ gap: spacing.sm }}>
            <Row style={{ alignItems: 'flex-start' }}>
              <Icon name="hospital-building" size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong}>{clinic.name}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{clinic.address}</Text>
              </View>
              <Badge label={city?.name.toUpperCase() ?? ''} tone="gold" />
            </Row>
            <Divider />
            <Row style={{ flexWrap: 'wrap' }} gap={6}>
              {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                <View key={d} style={[styles.day, s.visitingDays.includes(d) && { backgroundColor: colors.primary }]}>
                  <Text style={[font.tiny, { color: s.visitingDays.includes(d) ? '#fff' : colors.textFaint }]}>{dayShort(d)}</Text>
                </View>
              ))}
            </Row>
            {s.morning ? <Text style={[font.small, { color: colors.textMuted }]}>{t('morning')}: {formatTime(s.morning.start)} – {formatTime(s.morning.end)}</Text> : null}
            {s.evening ? <Text style={[font.small, { color: colors.textMuted }]}>{t('evening')}: {formatTime(s.evening.start)} – {formatTime(s.evening.end)}</Text> : null}
            <Row gap={spacing.sm}>
              <Button size="sm" variant="outline" icon="directions" title={t('getDirections')} onPress={() => openMaps(clinic)} style={{ flex: 1 }} />
              <Button size="sm" variant="outline" icon="phone-outline" title="Call" onPress={() => Linking.openURL(`tel:${clinic.phone.replace(/\s/g, '')}`)} style={{ flex: 1 }} />
            </Row>
          </Card>
        );
      })}
    </>
  );
}

function Specialization({ doctor }: { doctor: Doctor }) {
  const rows: [string, string, string][] = [
    ['medical-bag', 'Specialization', doctor.specialization],
    ['school-outline', 'Qualification', doctor.qualification],
    ['briefcase-outline', 'Experience', `${doctor.experienceYears}+ years`],
    ['translate', 'Speaks', doctor.languages.join(', ')],
  ];
  return (
    <View style={{ gap: spacing.md }}>
      {rows.map(([icon, k, v]) => (
        <Row key={k} style={{ alignItems: 'flex-start' }}>
          <Icon name={icon} size={18} color={colors.primary} />
          <Text style={[font.small, { color: colors.textMuted, width: 100 }]}>{k}</Text>
          <Text style={[font.smallStrong, { flex: 1 }]}>{v}</Text>
        </Row>
      ))}
    </View>
  );
}

const SAMPLE_REVIEWS = [
  { name: 'Verified patient', rating: 5, text: 'Very patient listener. Explained everything clearly and the treatment is working well.' },
  { name: 'Verified patient', rating: 5, text: 'Felt completely comfortable sharing my problem. Fully confidential and professional.' },
  { name: 'Verified patient', rating: 4, text: 'Online consultation was smooth and medicines were delivered on time.' },
];

function Reviews({ doctor }: { doctor: Doctor }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Row gap={spacing.md}>
        <Text style={{ fontSize: 34, fontWeight: '800', fontFamily: ff('800'), color: colors.text }}>{doctor.rating.toFixed(1)}</Text>
        <View>
          <Row gap={2}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Icon key={i} name={i <= Math.round(doctor.rating) ? 'star' : 'star-outline'} size={16} color={colors.accent} />
            ))}
          </Row>
          <Text style={[font.small, { color: colors.textMuted }]}>{doctor.reviewCount.toLocaleString('en-IN')} reviews</Text>
        </View>
      </Row>
      {SAMPLE_REVIEWS.map((r, i) => (
        <View key={i} style={styles.review}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={6}>
              <Icon name="account-circle" size={22} color={colors.textFaint} />
              <Text style={font.smallStrong}>{r.name}</Text>
            </Row>
            <Row gap={1}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Icon key={n} name={n <= r.rating ? 'star' : 'star-outline'} size={12} color={colors.accent} />
              ))}
            </Row>
          </Row>
          <Text style={[font.small, { color: colors.textMuted }]}>{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 300, backgroundColor: colors.primaryLight, overflow: 'hidden' },
  heroImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  heroShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 90 },
  heroBar: { position: 'absolute', left: spacing.lg, right: spacing.lg, justifyContent: 'space-between' },
  roundBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  sheet: { marginTop: -28, backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxxl * 2 },
  name: { fontSize: 23, fontWeight: '800', fontFamily: ff('800'), color: colors.text, letterSpacing: -0.3, flexShrink: 1 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg },
  statIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  tabs: { borderBottomWidth: 1, borderBottomColor: colors.border, marginTop: spacing.md, marginBottom: spacing.xs },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 2.5, borderBottomColor: 'transparent', marginBottom: -1 },
  tabActive: { borderBottomColor: colors.primary },
  type: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: spacing.md, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  typeActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  day: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.surfaceMuted },
  review: { gap: 4, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#EEEFED' },
});
