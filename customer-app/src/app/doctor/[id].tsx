import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Text, View } from 'react-native';

import { CartButton } from '@/components/domain';
import { Avatar, Badge, Button, Card, Divider, EmptyState, Header, Icon, Rating, Row, Screen, SectionHeader } from '@/components/ui';
import { cities, clinics, doctors } from '@/data/catalog';
import { useT } from '@/i18n';
import { availableDates } from '@/services/scheduling';
import { colors, font, spacing } from '@/theme';
import { openMaps } from '@/utils/maps';
import { dayShort, formatDate, formatTime, initials, rupees } from '@/utils/format';

export default function DoctorProfile() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const doctor = doctors.find((d) => d.id === id);

  if (!doctor) {
    return (
      <Screen>
        <Header title="Doctor" />
        <EmptyState icon="doctor" title="Doctor not found" />
      </Screen>
    );
  }

  const nextOnline = doctor.onlineAvailable ? availableDates(doctor, 'online')[0] : undefined;

  return (
    <Screen
      footer={
        <Row gap={spacing.md}>
          {doctor.onlineAvailable ? (
            <Button style={{ flex: 1 }} variant="secondary" icon="video-outline" title={`${t('online')} ${rupees(doctor.fees.online)}`} onPress={() => router.push({ pathname: '/book/[doctorId]', params: { doctorId: doctor.id, mode: 'online' } })} />
          ) : null}
          {doctor.offlineAvailable ? (
            <Button style={{ flex: 1 }} icon="hospital-building" title={`${t('offline')} ${rupees(doctor.fees.offline)}`} onPress={() => router.push({ pathname: '/book/[doctorId]', params: { doctorId: doctor.id, mode: 'offline' } })} />
          ) : null}
        </Row>
      }
    >
      <Header title={doctor.name} right={<CartButton />} />

      <Card style={{ alignItems: 'center', gap: spacing.sm }}>
        <Avatar label={initials(doctor.name)} size={88} />
        <Text style={font.h2}>{doctor.name}</Text>
        <Text style={[font.bodyStrong, { color: colors.primary }]}>{doctor.specialization}</Text>
        <Rating value={doctor.rating} count={doctor.reviewCount} />
        <Row style={{ marginTop: spacing.sm }} gap={spacing.xl}>
          <Stat label={t('experience')} value={`${doctor.experienceYears}+ yrs`} />
          <Stat label="Patients" value={`${Math.round(doctor.reviewCount * 7.5)}+`} />
          <Stat label="Languages" value={String(doctor.languages.length)} />
        </Row>
      </Card>

      <Card style={{ gap: spacing.md }}>
        <Info icon="school-outline" label={t('qualification')} value={doctor.qualification} />
        <Divider />
        <Info icon="translate" label="Speaks" value={doctor.languages.join(', ')} />
        <Divider />
        <Info icon="cash" label={t('fee')} value={[doctor.onlineAvailable && `${t('online')} ${rupees(doctor.fees.online)}`, doctor.offlineAvailable && `${t('offline')} ${rupees(doctor.fees.offline)}`].filter(Boolean).join('  ·  ')} />
      </Card>

      <SectionHeader title={t('about')} />
      <Text style={[font.body, { color: colors.textMuted, lineHeight: 22 }]}>{doctor.about}</Text>

      {doctor.onlineAvailable && doctor.onlineSchedule ? (
        <>
          <SectionHeader title="Online consultation" />
          <Card style={{ gap: spacing.sm }}>
            <Row>
              <Icon name="video-outline" size={20} color={colors.online} />
              <Text style={font.bodyStrong}>Video · Audio · Chat</Text>
              <Badge label={t('available').toUpperCase()} tone="info" style={{ marginLeft: 'auto' }} />
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]}>
              {doctor.onlineSchedule.days.map(dayShort).join(', ')} · {formatTime(doctor.onlineSchedule.start)} – {formatTime(doctor.onlineSchedule.end)}
            </Text>
            {nextOnline ? <Text style={[font.small, { color: colors.success }]}>Next available: {formatDate(nextOnline)}</Text> : null}
          </Card>
        </>
      ) : null}

      {doctor.offlineAvailable ? (
        <>
          <SectionHeader title={t('clinics')} />
          {doctor.schedules.map((s) => {
            const clinic = clinics.find((c) => c.id === s.clinicId);
            if (!clinic) return null;
            const city = cities.find((c) => c.id === clinic.cityId);
            const dates = availableDates(doctor, 'offline', clinic.id).slice(0, 3);
            return (
              <Card key={s.clinicId} style={{ gap: spacing.sm }}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <Icon name="hospital-building" size={20} color={colors.offline} />
                  <View style={{ flex: 1 }}>
                    <Text style={font.bodyStrong}>{clinic.name}</Text>
                    <Text style={[font.small, { color: colors.textMuted }]}>{clinic.address}</Text>
                  </View>
                  <Badge label={city?.name.toUpperCase() ?? ''} tone="gold" />
                </Row>
                <Divider />
                <Row style={{ flexWrap: 'wrap' }} gap={6}>
                  <Text style={[font.smallStrong, { color: colors.textMuted }]}>{t('visitingDays')}:</Text>
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <View key={d} style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: s.visitingDays.includes(d) ? colors.primary : colors.surfaceMuted }}>
                      <Text style={[font.tiny, { color: s.visitingDays.includes(d) ? '#fff' : colors.textFaint }]}>{dayShort(d)}</Text>
                    </View>
                  ))}
                </Row>
                {s.morning ? <Info icon="weather-sunset-up" label={t('morning')} value={`${formatTime(s.morning.start)} – ${formatTime(s.morning.end)}`} /> : null}
                {s.evening ? <Info icon="weather-night" label={t('evening')} value={`${formatTime(s.evening.start)} – ${formatTime(s.evening.end)}`} /> : null}
                {dates.length ? <Text style={[font.small, { color: colors.success }]}>Next dates: {dates.map(formatDate).join(' · ')}</Text> : null}
                <Row gap={spacing.sm}>
                  <Button size="sm" variant="outline" icon="directions" title={t('getDirections')} onPress={() => openMaps(clinic)} style={{ flex: 1 }} />
                  <Button size="sm" variant="outline" icon="phone-outline" title="Call clinic" onPress={() => Linking.openURL(`tel:${clinic.phone.replace(/\s/g, '')}`)} style={{ flex: 1 }} />
                </Row>
                <Button
                  size="sm"
                  icon="calendar-check"
                  title="Book at this clinic"
                  onPress={() => router.push({ pathname: '/book/[doctorId]', params: { doctorId: doctor.id, mode: 'offline', cityId: clinic.cityId, clinicId: clinic.id } })}
                />
              </Card>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={font.h3}>{value}</Text>
      <Text style={[font.small, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

function Info({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <Row style={{ alignItems: 'flex-start' }}>
      <Icon name={icon} size={18} color={colors.textMuted} />
      <Text style={[font.small, { color: colors.textMuted, width: 92 }]}>{label}</Text>
      <Text style={[font.smallStrong, { flex: 1 }]}>{value}</Text>
    </Row>
  );
}
