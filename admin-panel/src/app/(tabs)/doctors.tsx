import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ReasonForm, useNames } from '@/components/admin';
import { DataTable, PageHeader, Segmented, showMessage } from '@/components/common';
import { Avatar, Badge, Button, Card, Row, Screen } from '@/components/ui';
import { doctorPhoto } from '@/data/images';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { formatDateTime, initials, rupees, toISODate } from '@urja/shared/format';
import type { Doctor } from '@urja/shared/types';

type View_ = 'all' | 'requests';

export default function Doctors() {
  const s = useAdmin();
  const names = useNames();
  const params = useLocalSearchParams<{ view?: View_ }>();
  const view: View_ = params.view ?? 'all';
  const [rejecting, setRejecting] = useState<string>();
  const [today] = useState(() => toISODate(new Date()));
  const pending = s.changeRequests.filter((r) => r.status === 'pending');
  const handled = s.changeRequests.filter((r) => r.status !== 'pending');

  const approve = (id: string) => {
    const r = s.resolveChangeRequest(id, true);
    if (!r.ok) showMessage('Could not approve', r.error);
  };

  return (
    <Screen>
      <PageHeader
        title="Doctors"
        subtitle="Onboard doctors, check credentials and approve profile changes."
        actions={<Button title="Add doctor" icon="account-plus-outline" size="sm" onPress={() => router.push('/doctor/new')} />}
      />
      <Segmented
        options={[
          { value: 'all', label: 'All doctors', count: s.doctors.length },
          { value: 'requests', label: 'Change requests', count: pending.length },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />

      {view === 'all' ? (
        <DataTable<Doctor>
          rows={s.doctors}
          rowKey={(d) => d.id}
          onRowPress={(d) => router.push(`/doctor/${d.id}`)}
          columns={[
            {
              key: 'name',
              title: 'Doctor',
              flex: 1.4,
              render: (d) => (
                <Row gap={10} style={{ flexShrink: 1 }}>
                  <Avatar label={initials(d.name)} size={38} source={doctorPhoto(d.id)} />
                  <Text style={[font.bodyStrong, { flexShrink: 1 }]} numberOfLines={1}>{d.name}</Text>
                </Row>
              ),
            },
            { key: 'spec', title: 'Specialisation', flex: 1.5, render: (d) => d.specialization },
            {
              key: 'status',
              title: 'Status',
              flex: 1.1,
              render: (d) => {
                const a = s.accounts.find((x) => x.doctorId === d.id);
                return (
                  <Row gap={4} style={{ flexWrap: 'wrap' }}>
                    <Badge label={(a?.status ?? 'active').toUpperCase()} tone={a?.status === 'suspended' ? 'danger' : a?.status === 'invited' ? 'info' : 'success'} />
                    {a && !a.verified ? <Badge label="UNVERIFIED" tone="warning" /> : null}
                  </Row>
                );
              },
            },
            { key: 'fees', title: 'Fees', flex: 1.1, wideOnly: true, render: (d) => [d.onlineAvailable ? `Online ${rupees(d.fees.online)}` : '', d.offlineAvailable ? `Clinic ${rupees(d.fees.offline)}` : ''].filter(Boolean).join(' · ') },
            { key: 'up', title: 'Upcoming', flex: 0.7, align: 'right', render: (d) => String(s.appointments.filter((a) => a.doctorId === d.id && a.status === 'confirmed' && a.date >= today).length) },
            { key: 'rating', title: 'Rating', flex: 0.6, align: 'right', render: (d) => (d.reviewCount ? `★ ${d.rating.toFixed(1)}` : 'New') },
          ]}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          <Text style={[font.small, { color: colors.textMuted }]}>Fee and credential changes go live on the customer app only after approval. Bookings already made keep their original fee.</Text>
          {pending.length ? null : (
            <Card>
              <Text style={[font.body, { color: colors.textMuted }]}>No requests waiting.</Text>
            </Card>
          )}
          {pending.map((r) =>
            rejecting === r.id ? (
              <ReasonForm key={r.id} title={`Reject ${names.doctor(r.doctorId)}'s ${r.field} change?`} body="The doctor sees your note in the Doctor Panel." presets={['Please upload the degree certificate', 'Fee is above the platform limit']} confirmLabel="Reject" danger onSubmit={(note) => s.resolveChangeRequest(r.id, false, note)} onClose={() => setRejecting(undefined)} />
            ) : (
              <Card key={r.id} style={{ gap: spacing.sm }}>
                <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <Text style={font.bodyStrong}>{names.doctor(r.doctorId)}</Text>
                  <Text style={[font.small, { color: colors.textMuted }]}>{formatDateTime(r.at)}</Text>
                </Row>
                <Badge label={r.field.toUpperCase()} tone="info" />
                <Text style={[font.body, { color: colors.textMuted }]}>From: {r.from}</Text>
                <Text style={font.bodyStrong}>To: {r.to}</Text>
                <Row>
                  <Button title="Approve" icon="check" size="sm" onPress={() => approve(r.id)} />
                  <Button title="Reject" variant="danger" size="sm" onPress={() => setRejecting(r.id)} />
                  <Button title="Profile" variant="ghost" size="sm" onPress={() => router.push(`/doctor/${r.doctorId}`)} />
                </Row>
              </Card>
            ),
          )}
          {handled.length ? <Text style={[font.h3, { marginTop: spacing.md }]}>Handled</Text> : null}
          {handled.map((r) => (
            <Card key={r.id} style={{ gap: 4 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={font.bodyStrong}>{names.doctor(r.doctorId)} · {r.field}</Text>
                <Badge label={r.status.toUpperCase()} tone={r.status === 'approved' ? 'success' : 'danger'} />
              </Row>
              <Text style={[font.small, { color: colors.textMuted }]}>{r.from} → {r.to}</Text>
              {r.note ? <Text style={[font.small, { color: colors.textMuted }]}>Note: {r.note}</Text> : null}
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
