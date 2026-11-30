import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { useNames } from '@/components/admin';
import { appointmentStatus, DataTable, PageHeader, Segmented } from '@/components/common';
import { Badge, Chip, Input, Row, Screen } from '@/components/ui';
import { allStranded, suspendedWithBookings } from '@/services/metrics';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, formatTime, rupees, toISODate } from '@urja/shared/format';
import type { Appointment } from '@urja/shared/types';

type View = 'today' | 'upcoming' | 'past' | 'cancelled' | 'attention';

const byTime = (a: Appointment, b: Appointment) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`);

export default function Appointments() {
  const { appointments, doctors, accounts, cities } = useAdmin();
  const names = useNames();
  const params = useLocalSearchParams<{ view?: View }>();
  const view: View = params.view ?? 'today';
  const [now] = useState(() => new Date());
  const today = toISODate(now);
  const [q, setQ] = useState('');
  const [doctorId, setDoctorId] = useState<string>();
  const [cityId, setCityId] = useState<string>();
  const [mode, setMode] = useState<'online' | 'offline'>();

  const attention = [...suspendedWithBookings(accounts, appointments, now), ...allStranded(doctors, appointments, now)];
  const attentionIds = new Set(attention.map((a) => a.id));

  const base: Record<View, Appointment[]> = {
    today: appointments.filter((a) => a.date === today).sort(byTime),
    upcoming: appointments.filter((a) => a.date > today && a.status === 'confirmed').sort(byTime),
    past: appointments.filter((a) => a.date < today && a.status !== 'cancelled').sort((a, b) => byTime(b, a)),
    cancelled: appointments.filter((a) => a.status === 'cancelled').sort((a, b) => byTime(b, a)),
    attention: [...new Map(attention.map((a) => [a.id, a])).values()].sort(byTime),
  };

  const term = q.trim().toLowerCase();
  const rows = base[view].filter(
    (a) =>
      (!doctorId || a.doctorId === doctorId) &&
      (!mode || a.mode === mode) &&
      (!cityId || a.cityId === cityId) &&
      (!term || a.patient.name.toLowerCase().includes(term) || a.id.toLowerCase().includes(term) || (a.patient.phone ?? '').includes(term)),
  );

  return (
    <Screen>
      <PageHeader title="Appointments" subtitle="Every doctor, every clinic and online. Booking rules are the same as in the customer app." />
      <Segmented
        options={[
          { value: 'today', label: 'Today', count: base.today.length },
          { value: 'upcoming', label: 'Upcoming', count: base.upcoming.length },
          { value: 'past', label: 'Past' },
          { value: 'cancelled', label: 'Cancelled' },
          { value: 'attention', label: 'Needs attention', count: base.attention.length },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />
      <Input icon="magnify" value={q} onChangeText={setQ} placeholder="Search patient name, phone or booking ID" autoCapitalize="none" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label="All doctors" selected={!doctorId} onPress={() => setDoctorId(undefined)} />
        {doctors.map((d) => (
          <Chip key={d.id} label={d.name.replace(/^Dr\.\s*/, 'Dr ')} selected={doctorId === d.id} onPress={() => setDoctorId(doctorId === d.id ? undefined : d.id)} />
        ))}
      </ScrollView>
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip icon="video-outline" label="Online" selected={mode === 'online'} onPress={() => setMode(mode === 'online' ? undefined : 'online')} />
        <Chip icon="hospital-building" label="In-clinic" selected={mode === 'offline'} onPress={() => setMode(mode === 'offline' ? undefined : 'offline')} />
        {cities.map((c) => (
          <Chip key={c.id} label={c.name} selected={cityId === c.id} onPress={() => setCityId(cityId === c.id ? undefined : c.id)} />
        ))}
      </Row>
      {view === 'attention' ? (
        <Text style={[font.small, { color: colors.textMuted }]}>
          Bookings whose doctor is suspended, or that no longer fit the doctor’s timings or leave. They are never cancelled automatically: reschedule or cancel each one so the patient is told.
        </Text>
      ) : null}
      <Text style={[font.small, { color: colors.textMuted }]}>{rows.length} appointment{rows.length === 1 ? '' : 's'}</Text>

      <DataTable<Appointment>
        rows={rows}
        rowKey={(a) => a.id}
        limit={200}
        empty="No appointments match."
        onRowPress={(a) => router.push(`/appointment/${a.id}`)}
        columns={[
          { key: 'patient', title: 'Patient', flex: 1.3, render: (a) => a.patient.name },
          { key: 'when', title: 'When', flex: 1.1, render: (a) => `${a.date === today ? 'Today' : formatDate(a.date)}, ${formatTime(a.time)}` },
          { key: 'doctor', title: 'Doctor', flex: 1.4, render: (a) => names.doctor(a.doctorId) },
          { key: 'where', title: 'Where', flex: 1.1, render: (a) => (a.mode === 'online' ? 'Online' : names.clinic(a.clinicId)) },
          { key: 'pay', title: 'Payment', flex: 1, wideOnly: true, render: (a) => `${rupees(a.fee)} · ${a.paymentStatus === 'pay_at_clinic' ? 'at clinic' : a.paymentStatus}` },
          {
            key: 'status',
            title: 'Status',
            flex: 0.9,
            render: (a) => (
              <Row gap={4} style={{ flexWrap: 'wrap' }}>
                <Badge label={appointmentStatus(a).label} tone={appointmentStatus(a).tone} />
                {attentionIds.has(a.id) ? <Badge label="CHECK" tone="warning" /> : null}
              </Row>
            ),
          },
        ]}
      />
      {rows.length > 200 ? <Text style={[font.small, { color: colors.textMuted }]}>Showing the first 200. Narrow the filters to see more.</Text> : null}
    </Screen>
  );
}
