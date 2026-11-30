import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { useNames } from '@/components/admin';
import { confirmAction, goBack } from '@/components/common';
import { Button, Card, Chip, EmptyState, Header, Input, ListItem, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { toISODate } from '@urja/shared/format';
import type { Clinic } from '@urja/shared/types';

export default function ClinicEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useAdmin();
  const names = useNames();
  const isNew = id === 'new';
  const existing = s.clinics.find((c) => c.id === id);
  const [c, setC] = useState<Clinic | undefined>(() =>
    isNew ? { id: '', cityId: s.cities[0]?.id ?? '', name: 'URJA Ayurveda Clinic, ', address: '', phone: '+91 ', lat: 0, lng: 0, active: true } : existing,
  );
  const [coords, setCoords] = useState(existing ? `${existing.lat}, ${existing.lng}` : '');
  const [error, setError] = useState('');
  const [today] = useState(() => toISODate(new Date()));

  if (!c) {
    return (
      <Screen>
        <Header title="Clinic" />
        <EmptyState icon="hospital-building" title="Clinic not found" action="All clinics" onAction={() => router.replace('/clinics')} />
      </Screen>
    );
  }

  const doctors = s.doctors.filter((d) => d.schedules.some((sc) => sc.clinicId === c.id));
  const upcoming = s.appointments.filter((a) => a.clinicId === c.id && a.status === 'confirmed' && a.date >= today);

  const save = () => {
    if (c.name.trim().length < 8) return setError('Enter the clinic name.');
    if (c.address.trim().length < 10) return setError('Enter the full address with pincode.');
    if (c.phone.replace(/\D/g, '').length < 10) return setError('Enter the clinic phone number.');
    const [lat, lng] = coords.split(',').map((x) => Number(x.trim()));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) return setError('Enter map coordinates as "latitude, longitude" (copy them from Google Maps). Patients use them for directions.');
    const next = { ...c, name: c.name.trim(), address: c.address.trim(), lat, lng, id: isNew ? `c-${c.cityId}-${Date.now().toString(36)}` : c.id };
    s.saveClinic(next);
    router.replace('/clinics');
  };

  const toggle = () => {
    if (c.active === false) return s.setClinicActive(c.id, true);
    confirmAction(
      'Close this clinic?',
      `No new bookings will be offered here.${upcoming.length ? ` ${upcoming.length} upcoming booking(s) stay as they are: reschedule or cancel them from Appointments.` : ''} Doctors keep their other locations.`,
      'Close clinic',
      () => s.setClinicActive(c.id, false),
      true,
    );
  };

  return (
    <Screen>
      <Header title={isNew ? 'Add clinic' : c.name} subtitle={isNew ? 'New location' : names.city(c.cityId)} />
      {existing?.active === false ? <Notice tone="warning" text="Closed: not offered for new bookings." /> : null}
      <Card style={{ gap: spacing.md, maxWidth: 720 }}>
        <Text style={[font.smallStrong, { color: colors.textMuted }]}>City</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          {s.cities.map((x) => (
            <Chip key={x.id} label={x.name} selected={c.cityId === x.id} onPress={() => setC({ ...c, cityId: x.id })} />
          ))}
        </Row>
        <Input label="Name" value={c.name} onChangeText={(v) => setC({ ...c, name: v })} />
        <Input label="Address" value={c.address} onChangeText={(v) => setC({ ...c, address: v })} multiline />
        <Input label="Phone" value={c.phone} onChangeText={(v) => setC({ ...c, phone: v })} keyboardType="phone-pad" />
        <Input label="Map coordinates" value={coords} onChangeText={setCoords} placeholder="18.5246, 73.8418" />
        {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="ghost" onPress={() => goBack('/clinics')} />
          <Button title={isNew ? 'Add clinic' : 'Save'} onPress={save} />
        </Row>
      </Card>
      {!isNew ? (
        <>
          <SectionHeader title={`Doctors here (${doctors.length})`} />
          <Card padded={false}>
            {doctors.map((d) => (
              <ListItem key={d.id} title={d.name} subtitle={d.specialization} onPress={() => router.push(`/doctor/${d.id}`)} />
            ))}
            {!doctors.length ? <Text style={[font.body, { color: colors.textMuted, padding: spacing.lg }]}>No doctor has timings here yet. Doctors add a clinic from their Availability screen.</Text> : null}
          </Card>
          <Button title={c.active === false ? 'Re-open clinic' : 'Close clinic'} variant={c.active === false ? 'secondary' : 'danger'} onPress={toggle} />
        </>
      ) : null}
    </Screen>
  );
}
