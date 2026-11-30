import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { useRequireAuth } from '@/components/domain';
import { AppointmentCard } from '@/components/AppointmentCard';
import { Button, Chip, EmptyState, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { isUpcoming } from '@/services/scheduling';
import { useApp } from '@/store/AppStore';
import { font } from '@/theme';

export default function Appointments() {
  const t = useT();
  const { appointments, user } = useApp();
  const requireAuth = useRequireAuth();
  const [tab, setTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');

  if (!user) {
    return (
      <Screen>
        <Text style={font.h1}>{t('myAppointments')}</Text>
        <EmptyState icon="calendar-lock" title={t('loginRequired')} body="Log in to view and manage your appointments." action={t('login')} onAction={() => requireAuth(() => {})} />
      </Screen>
    );
  }

  const sorted = [...appointments].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const list =
    tab === 'upcoming'
      ? sorted.filter((a) => isUpcoming(a))
      : tab === 'cancelled'
        ? sorted.filter((a) => a.status === 'cancelled').reverse()
        : sorted.filter((a) => a.status !== 'cancelled' && !isUpcoming(a)).reverse();

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={font.h1}>{t('myAppointments')}</Text>
        <Button title="New" size="sm" icon="plus" onPress={() => router.push('/doctors')} />
      </Row>
      <Row>
        <Chip label={t('upcoming')} selected={tab === 'upcoming'} onPress={() => setTab('upcoming')} />
        <Chip label={t('past')} selected={tab === 'past'} onPress={() => setTab('past')} />
        <Chip label={t('cancelled')} selected={tab === 'cancelled'} onPress={() => setTab('cancelled')} />
      </Row>
      {list.length ? (
        list.map((a) => <AppointmentCard key={a.id} a={a} />)
      ) : (
        <EmptyState icon="calendar-blank-outline" title={t('noAppointments')} body="Find a doctor and book an online or in-clinic consultation." action={t('bookNow')} onAction={() => router.push('/doctors')} />
      )}
    </Screen>
  );
}
