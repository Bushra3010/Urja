import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Avatar, Badge, Card, Chip, EmptyState, Input, Notice, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, initials, toISODate } from '@urja/shared/format';

type Sort = 'recent' | 'name' | 'visits';

export default function Patients() {
  const t = useT();
  const { patients, appointments, reports } = useDoctor();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [today] = useState(() => toISODate(new Date()));

  const rows = patients
    .map((p) => {
      const mine = appointments.filter((a) => a.patient.id === p.id);
      const visits = mine.filter((a) => a.status === 'completed');
      const last = visits.map((a) => a.date).sort().pop();
      const next = mine.filter((a) => a.status === 'confirmed' && a.date >= today).map((a) => a.date).sort()[0];
      return { p, visits: visits.length, last, next, reports: reports.filter((r) => r.patientId === p.id).length };
    })
    .filter(({ p }) => {
      const s = q.trim().toLowerCase();
      return !s || p.name.toLowerCase().includes(s) || p.phone.includes(s.replace(/\D/g, '') || '§');
    })
    .sort((a, b) => (sort === 'name' ? a.p.name.localeCompare(b.p.name) : sort === 'visits' ? b.visits - a.visits : (b.last ?? '').localeCompare(a.last ?? '')));

  return (
    <Screen>
      <Text style={font.h1}>{t('tabPatients')}</Text>
      <Input icon="magnify" placeholder={t('searchPatients')} value={q} onChangeText={setQ} autoCapitalize="none" />
      <Row>
        <Chip label="Recent" selected={sort === 'recent'} onPress={() => setSort('recent')} />
        <Chip label="A–Z" selected={sort === 'name'} onPress={() => setSort('name')} />
        <Chip label="Most visits" selected={sort === 'visits'} onPress={() => setSort('visits')} />
      </Row>
      <Notice icon="shield-lock-outline" text="Only patients who booked with you are listed. Opening a record is logged for privacy." />
      {rows.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
          {rows.map(({ p, visits, last, next, reports: rc }) => (
            <Card key={p.id} onPress={() => router.push(`/patient/${p.id}`)} containerStyle={{ flexGrow: 1, flexBasis: 320 }} style={{ gap: spacing.sm }}>
              <Row gap={spacing.md}>
                <Avatar label={initials(p.name)} size={46} />
                <View style={{ flex: 1 }}>
                  <Text style={font.bodyStrong}>{p.name}</Text>
                  <Text style={[font.small, { color: colors.textMuted }]}>
                    {p.age} yrs · {p.gender}{p.city ? ` · ${p.city}` : ''}
                  </Text>
                </View>
                {next ? <Badge label={next === today ? 'TODAY' : `NEXT ${formatDate(next).toUpperCase()}`} tone="success" /> : null}
              </Row>
              <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{p.conditions.join(', ') || 'No conditions recorded'}</Text>
              <Row gap={spacing.md}>
                <Text style={[font.small, { color: colors.textFaint }]}>{visits} visit{visits === 1 ? '' : 's'}</Text>
                <Text style={[font.small, { color: colors.textFaint }]}>{last ? `Last ${formatDate(last)}` : 'No completed visits'}</Text>
                {rc ? <Text style={[font.small, { color: colors.primary }]}>{rc} report{rc > 1 ? 's' : ''}</Text> : null}
              </Row>
            </Card>
          ))}
        </View>
      ) : (
        <EmptyState icon="account-search-outline" title="No patients found" body="Try another name or phone number." />
      )}
    </Screen>
  );
}
