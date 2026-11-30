import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { DataTable, PageHeader, showMessage } from '@/components/common';
import { Badge, Button, Card, Chip, Input, Row, Screen, SectionHeader } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import type { Clinic } from '@urja/shared/types';

export default function Clinics() {
  const s = useAdmin();
  const [city, setCity] = useState('');
  const [adding, setAdding] = useState(false);
  const doctorsAt = (id: string) => s.doctors.filter((d) => d.schedules.some((sc) => sc.clinicId === id)).length;

  const addCity = () => {
    const r = s.addCity(city, 'Maharashtra');
    if (!r.ok) return showMessage(r.error);
    setCity('');
    setAdding(false);
  };

  return (
    <Screen>
      <PageHeader title="Clinics" subtitle="Cities and clinic locations patients can book." actions={<Button title="Add clinic" icon="plus" size="sm" onPress={() => router.push('/clinic/new')} />} />
      <DataTable<Clinic>
        rows={s.clinics}
        rowKey={(c) => c.id}
        onRowPress={(c) => router.push(`/clinic/${c.id}`)}
        columns={[
          { key: 'n', title: 'Clinic', flex: 1.6, render: (c) => c.name },
          { key: 'city', title: 'City', flex: 0.7, render: (c) => s.cities.find((x) => x.id === c.cityId)?.name ?? c.cityId },
          { key: 'ph', title: 'Phone', flex: 1, wideOnly: true, render: (c) => c.phone },
          { key: 'd', title: 'Doctors', flex: 0.6, align: 'right', render: (c) => String(doctorsAt(c.id)) },
          { key: 'st', title: 'Status', flex: 0.7, render: (c) => <Badge label={c.active === false ? 'CLOSED' : 'OPEN'} tone={c.active === false ? 'neutral' : 'success'} /> },
        ]}
      />
      <SectionHeader title="Cities" />
      <Card style={{ gap: spacing.md }}>
        <Row style={{ flexWrap: 'wrap' }}>
          {s.cities.map((c) => (
            <Chip key={c.id} label={`${c.name} · ${s.clinics.filter((x) => x.cityId === c.id && x.active !== false).length}`} />
          ))}
        </Row>
        {adding ? (
          <View style={{ gap: spacing.sm }}>
            <Input label="City name" value={city} onChangeText={setCity} placeholder="Kolhapur" autoFocus onSubmitEditing={addCity} />
            <Row style={{ justifyContent: 'flex-end' }}>
              <Button title="Cancel" variant="ghost" size="sm" onPress={() => setAdding(false)} />
              <Button title="Add city" size="sm" onPress={addCity} />
            </Row>
          </View>
        ) : (
          <Button title="Add city" icon="map-marker-plus-outline" variant="secondary" size="sm" onPress={() => setAdding(true)} style={{ alignSelf: 'flex-start' }} />
        )}
        <Text style={[font.small, { color: colors.textMuted }]}>A city shows in the customer app’s city picker once it has an open clinic or an online doctor.</Text>
      </Card>
    </Screen>
  );
}
