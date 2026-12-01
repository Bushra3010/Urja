/**
 * Confidential medical records: prescriptions, reports, consultations, treatment & follow-ups.
 * Phase 2: files upload via `expo-document-picker` / `expo-image-picker` to private, encrypted storage
 * with short-lived signed URLs; prescriptions download as server-generated PDFs.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share, Text, View } from 'react-native';

import { AppointmentCard } from '@/components/AppointmentCard';
import { Badge, Button, Card, Chip, EmptyState, Header, Icon, Input, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, spacing } from '@/theme';
import type { MedicalRecord } from '@/types';
import { formatDate, toISODate } from '@/utils/format';

type Filter = 'all' | MedicalRecord['type'] | 'history';

const typeMeta: Record<MedicalRecord['type'], { icon: string; label: string; tone: 'success' | 'info' | 'gold' }> = {
  prescription: { icon: 'pill', label: 'PRESCRIPTION', tone: 'success' },
  report: { icon: 'file-chart-outline', label: 'REPORT', tone: 'info' },
  consultation: { icon: 'stethoscope', label: 'CONSULTATION', tone: 'gold' },
};

function downloadPrescription(r: MedicalRecord) {
  const text = [
    `URJA — ${r.title}`,
    `Doctor: ${r.doctorName ?? '-'}`,
    `Date: ${formatDate(r.date)}`,
    '',
    ...(r.medicines ?? []).map((m, i) => `${i + 1}. ${m.name} — ${m.dosage} (${m.duration})`),
    '',
    r.notes ? `Advice: ${r.notes}` : '',
  ].join('\n');
  Share.share({ message: text, title: r.title });
}

export default function Records() {
  const params = useLocalSearchParams<{ type?: Filter }>();
  const { records, appointments, addRecord } = useApp();
  const [filter, setFilter] = useState<Filter>(params.type ?? 'all');
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');

  const list = filter === 'all' || filter === 'history' ? records : records.filter((r) => r.type === filter);
  const history = appointments.filter((a) => a.status === 'completed');

  return (
    <Screen>
      <Header title="Medical records" subtitle="Private · visible only to you & your doctors" />
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Prescriptions" selected={filter === 'prescription'} onPress={() => setFilter('prescription')} />
        <Chip label="Reports" selected={filter === 'report'} onPress={() => setFilter('report')} />
        <Chip label="Consultations" selected={filter === 'consultation'} onPress={() => setFilter('consultation')} />
        <Chip label="Treatment history" selected={filter === 'history'} onPress={() => setFilter('history')} />
      </Row>

      {filter === 'history' ? (
        <>
          <SectionHeader title="Consultation & treatment history" />
          {history.length ? history.map((a) => <AppointmentCard key={a.id} a={a} />) : <EmptyState icon="history" title="No past consultations yet" />}
          <SectionHeader title="Follow-ups" />
          {history.map((a) => (
            <Card key={`f-${a.id}`}>
              <Row>
                <Icon name="calendar-refresh" size={20} color={colors.primary} />
                <Text style={[font.body, { flex: 1 }]}>Follow-up recommended after {formatDate(a.date)}</Text>
                <Button size="sm" title="Book" onPress={() => router.push({ pathname: '/book/[doctorId]', params: { doctorId: a.doctorId, mode: a.mode, cityId: a.cityId, clinicId: a.clinicId } })} />
              </Row>
            </Card>
          ))}
        </>
      ) : (
        <>
          {uploading ? (
            <Card style={{ gap: spacing.md }}>
              <Text style={font.h3}>Upload medical report</Text>
              <Input label="Report name" placeholder="e.g. Blood test — CBC" value={title} onChangeText={setTitle} />
              <Input label="Notes (optional)" value={notes} onChangeText={setNotes} />
              <Notice icon="paperclip" text="File picker (PDF / photo) will be enabled with secure cloud storage in the development phase." />
              <Row>
                <Button style={{ flex: 1 }} variant="ghost" title="Cancel" onPress={() => setUploading(false)} />
                <Button
                  style={{ flex: 1 }}
                  title="Save"
                  disabled={title.trim().length < 2}
                  onPress={() => {
                    addRecord({ type: 'report', title: title.trim(), notes: notes.trim() || undefined, date: toISODate(new Date()) });
                    setTitle('');
                    setNotes('');
                    setUploading(false);
                  }}
                />
              </Row>
            </Card>
          ) : (
            <Button variant="secondary" icon="upload" title="Upload medical report" onPress={() => setUploading(true)} />
          )}

          {list.length ? (
            list.map((r) => (
              <Card key={r.id} style={{ gap: spacing.sm }}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <Icon name={typeMeta[r.type].icon} size={22} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={font.bodyStrong}>{r.title}</Text>
                    <Text style={[font.small, { color: colors.textMuted }]}>{[r.doctorName, formatDate(r.date)].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Badge label={typeMeta[r.type].label} tone={typeMeta[r.type].tone} />
                </Row>
                {r.medicines?.map((m) => (
                  <Row key={m.name} style={{ alignItems: 'flex-start' }}>
                    <Icon name="circle-small" size={18} color={colors.textMuted} />
                    <Text style={[font.small, { flex: 1 }]}>
                      <Text style={{ fontWeight: '700', fontFamily: ff('700') }}>{m.name}</Text> — {m.dosage} · {m.duration}
                    </Text>
                  </Row>
                ))}
                {r.notes ? <Text style={[font.small, { color: colors.textMuted }]}>{r.notes}</Text> : null}
                {r.type === 'prescription' ? <Button size="sm" variant="outline" icon="download" title="Download prescription" onPress={() => downloadPrescription(r)} /> : null}
              </Card>
            ))
          ) : (
            <EmptyState icon="folder-outline" title="No records here yet" />
          )}
        </>
      )}
    </Screen>
  );
}
