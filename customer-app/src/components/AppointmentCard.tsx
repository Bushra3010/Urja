import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { clinics, doctors } from '@/data/catalog';
import { doctorPhoto } from '@/data/images';
import { useT } from '@/i18n';
import { colors, font, spacing } from '@/theme';
import type { Appointment } from '@/types';
import { formatDate, formatTime, initials } from '@/utils/format';
import { Avatar, Badge, Card, Icon, Row } from './ui';

export function AppointmentCard({ a }: { a: Appointment }) {
  const t = useT();
  const doctor = doctors.find((d) => d.id === a.doctorId);
  const clinic = clinics.find((c) => c.id === a.clinicId);
  const tone = a.status === 'cancelled' ? 'danger' : a.status === 'no_show' ? 'warning' : a.status === 'completed' ? 'neutral' : 'success';
  return (
    <Card onPress={() => router.push(`/appointment/${a.id}`)} style={{ gap: spacing.md }}>
      <Row style={{ alignItems: 'flex-start' }}>
        <Avatar label={initials(doctor?.name ?? '?')} size={48} source={doctor ? doctorPhoto(doctor.id) : undefined} />
        <View style={{ flex: 1 }}>
          <Text style={font.bodyStrong}>{doctor?.name}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{doctor?.specialization}</Text>
        </View>
        <Badge label={a.status === 'no_show' ? 'MISSED' : a.status.toUpperCase()} tone={tone} />
      </Row>
      <Row gap={spacing.lg} style={{ flexWrap: 'wrap' }}>
        <Row gap={4}>
          <Icon name="calendar" size={16} color={colors.textMuted} />
          <Text style={font.smallStrong}>{formatDate(a.date)}</Text>
        </Row>
        <Row gap={4}>
          <Icon name="clock-outline" size={16} color={colors.textMuted} />
          <Text style={font.smallStrong}>{formatTime(a.time)}</Text>
        </Row>
        <Row gap={4}>
          <Icon name={a.mode === 'online' ? 'video-outline' : 'hospital-building'} size={16} color={colors.textMuted} />
          <Text style={font.smallStrong} numberOfLines={1}>{a.mode === 'online' ? t('online') : clinic?.name.split(',')[1]?.trim() ?? t('offline')}</Text>
        </Row>
      </Row>
      <Text style={[font.small, { color: colors.textMuted }]}>Patient: {a.patient.name}</Text>
    </Card>
  );
}
