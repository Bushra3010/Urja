import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { DoctorCard } from '@/components/domain';
import { Chip, EmptyState, Input, Row, Screen } from '@/components/ui';
import { cities, clinics, doctors } from '@/data/catalog';
import { useT } from '@/i18n';
import { isAvailableToday } from '@/services/scheduling';
import { colors, font, spacing } from '@/theme';
import type { ConsultMode } from '@/types';

export default function Doctors() {
  const t = useT();
  const params = useLocalSearchParams<{ mode?: ConsultMode; city?: string; q?: string }>();
  const [query, setQuery] = useState(params.q ?? '');
  // Speciality shortcuts from Home pass ?q=; follow them when the tab is reused.
  const [lastQ, setLastQ] = useState(params.q);
  if (params.q !== lastQ) {
    setLastQ(params.q);
    setQuery(params.q ?? '');
  }
  const [city, setCity] = useState<string | undefined>(params.city);
  const [mode, setMode] = useState<ConsultMode | undefined>(params.mode);
  const [todayOnly, setTodayOnly] = useState(false);

  const [lastModeParam, setLastModeParam] = useState(params.mode);
  if (params.mode !== lastModeParam) {
    setLastModeParam(params.mode);
    if (params.mode) setMode(params.mode);
  }

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((d) => {
      if (q && !`${d.name} ${d.specialization} ${d.qualification}`.toLowerCase().includes(q)) return false;
      if (mode === 'online' && !d.onlineAvailable) return false;
      if (mode === 'offline' && !d.offlineAvailable) return false;
      if (city && !d.schedules.some((s) => clinics.find((c) => c.id === s.clinicId)?.cityId === city)) return false;
      if (todayOnly && !isAvailableToday(d).any) return false;
      return true;
    });
  }, [query, city, mode, todayOnly]);

  return (
    <Screen>
      <Text style={font.h1}>{t('tabDoctors')}</Text>
      <Input icon="magnify" placeholder="Search by name or specialization" value={query} onChangeText={setQuery} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label={t('allCities')} selected={!city} onPress={() => setCity(undefined)} />
        {cities.map((c) => (
          <Chip key={c.id} label={c.name} icon="map-marker-outline" selected={city === c.id} onPress={() => setCity(city === c.id ? undefined : c.id)} />
        ))}
      </ScrollView>
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip label={t('online')} icon="video-outline" selected={mode === 'online'} onPress={() => setMode(mode === 'online' ? undefined : 'online')} />
        <Chip label={t('offline')} icon="hospital-building" selected={mode === 'offline'} onPress={() => setMode(mode === 'offline' ? undefined : 'offline')} />
        <Chip label="Available today" icon="calendar-today" selected={todayOnly} onPress={() => setTodayOnly(!todayOnly)} />
      </Row>

      <Text style={[font.small, { color: colors.textMuted }]}>{list.length} {list.length === 1 ? 'doctor' : 'doctors'}</Text>
      {list.length ? (
        list.map((d) => <DoctorCard key={d.id} doctor={d} />)
      ) : (
        <EmptyState icon="doctor" title="No doctors match these filters" body="Try another city or consultation type." />
      )}
    </Screen>
  );
}
