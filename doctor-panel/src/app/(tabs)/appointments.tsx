import { useState } from 'react';
import { Text, View } from 'react-native';

import { AppointmentRow, clinicName, DateStrip, Segmented } from '@/components/common';
import { Chip, EmptyState, Row, Screen, SectionHeader } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, toISODate } from '@urja/shared/format';
import { isUpcoming } from '@urja/shared/scheduling';
import type { Appointment } from '@urja/shared/types';

type View_ = 'day' | 'upcoming' | 'past' | 'cancelled';

export default function Appointments() {
  const t = useT();
  const me = useMe();
  const { appointments } = useDoctor();
  const [now] = useState(() => new Date());
  const today = toISODate(now);
  const [view, setView] = useState<View_>('day');
  const [date, setDate] = useState(today);
  const [filter, setFilter] = useState<string>('all'); // all | online | clinicId

  const dates = Array.from({ length: 21 }, (_, i) => toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i - 2)));
  const counts: Record<string, number> = {};
  for (const a of appointments) if (a.status !== 'cancelled') counts[a.date] = (counts[a.date] ?? 0) + 1;

  const matches = (a: Appointment) => filter === 'all' || (filter === 'online' ? a.mode === 'online' : a.clinicId === filter);
  const sorted = [...appointments].filter(matches).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  let list: Appointment[];
  if (view === 'day') list = sorted.filter((a) => a.date === date);
  else if (view === 'upcoming') list = sorted.filter((a) => isUpcoming(a, now));
  else if (view === 'cancelled') list = sorted.filter((a) => a.status === 'cancelled').reverse();
  else list = sorted.filter((a) => a.status !== 'cancelled' && !isUpcoming(a, now) && a.date <= today).reverse();

  const groups: { date: string; items: Appointment[] }[] = [];
  for (const a of list) {
    const g = groups[groups.length - 1];
    if (g && g.date === a.date) g.items.push(a);
    else groups.push({ date: a.date, items: [a] });
  }

  const filters = [
    { id: 'all', label: t('all') },
    ...(me.onlineAvailable ? [{ id: 'online', label: t('online') }] : []),
    ...me.schedules.map((s) => ({ id: s.clinicId, label: clinicName(s.clinicId) })),
  ];

  const dayBooked = list.filter((a) => a.status !== 'cancelled');

  return (
    <Screen>
      <Text style={font.h1}>{t('tabAppointments')}</Text>
      <Segmented
        options={[
          { value: 'day', label: 'By day' },
          { value: 'upcoming', label: t('upcoming') },
          { value: 'past', label: t('past') },
          { value: 'cancelled', label: t('cancelled') },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'day' ? <DateStrip dates={dates} value={date} onChange={setDate} counts={counts} /> : null}
      <Row style={{ flexWrap: 'wrap' }}>
        {filters.map((f) => (
          <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />
        ))}
      </Row>

      {view === 'day' ? (
        <>
          <SectionHeader title={date === today ? `${t('today')} · ${formatDate(date)}` : formatDate(date)} />
          <Text style={[font.small, { color: colors.textMuted, marginTop: -spacing.sm }]}>
            {dayBooked.length} booked · {dayBooked.filter((a) => a.mode === 'online').length} online · {dayBooked.filter((a) => a.mode === 'offline').length} in-clinic
          </Text>
          {list.length ? list.map((a) => <AppointmentRow key={a.id} a={a} />) : <EmptyState icon="calendar-blank-outline" title={t('noAppointments')} body="Nothing booked for this day." />}
        </>
      ) : groups.length ? (
        groups.map((g) => (
          <View key={g.date} style={{ gap: spacing.sm }}>
            <Text style={[font.smallStrong, { color: colors.textMuted }]}>{g.date === today ? `${t('today')} · ` : ''}{formatDate(g.date)}</Text>
            {g.items.map((a) => (
              <AppointmentRow key={a.id} a={a} />
            ))}
          </View>
        ))
      ) : (
        <EmptyState icon="calendar-blank-outline" title={t('noAppointments')} />
      )}
    </Screen>
  );
}
