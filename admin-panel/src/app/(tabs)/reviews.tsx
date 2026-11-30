import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useNames } from '@/components/admin';
import { PageHeader, Segmented } from '@/components/common';
import { Badge, Button, Card, Row, Screen } from '@/components/ui';
import { looksFlagged } from '@/services/metrics';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { formatDate } from '@urja/shared/format';

type Item = { key: string; kind: 'doctor' | 'product'; subject: string; subjectId: string; author: string; rating: number; comment: string; date: string; hidden?: boolean; reply?: string; toggle: (hidden: boolean) => void };
type View_ = 'flagged' | 'doctor' | 'product' | 'hidden';

export default function Reviews() {
  const s = useAdmin();
  const names = useNames();
  const [view, setView] = useState<View_>('flagged');

  const items: Item[] = [
    ...s.doctorReviews.map((r) => ({ key: r.id, kind: 'doctor' as const, subject: names.doctor(r.doctorId), subjectId: r.doctorId, author: r.patientName, rating: r.rating, comment: r.comment, date: r.date, hidden: r.hidden, reply: r.reply, toggle: (h: boolean) => s.setDoctorReviewHidden(r.id, h) })),
    ...s.products.flatMap((p) => p.reviews.map((r) => ({ key: `${p.id}-${r.id}`, kind: 'product' as const, subject: p.name, subjectId: p.id, author: r.author, rating: r.rating, comment: r.comment, date: r.date, hidden: r.hidden, toggle: (h: boolean) => s.setProductReviewHidden(p.id, r.id, h) }))),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const filters: Record<View_, (i: Item) => boolean> = {
    flagged: (i) => !i.hidden && looksFlagged(i.comment, i.rating),
    doctor: (i) => !i.hidden && i.kind === 'doctor',
    product: (i) => !i.hidden && i.kind === 'product',
    hidden: (i) => !!i.hidden,
  };
  const rows = items.filter(filters[view]);

  return (
    <Screen>
      <PageHeader title="Reviews" subtitle="Hide reviews that are abusive, share phone numbers or contain medical details. Honest negative reviews stay up." />
      <Segmented
        options={[
          { value: 'flagged', label: 'Flagged', count: items.filter(filters.flagged).length },
          { value: 'doctor', label: 'Doctors' },
          { value: 'product', label: 'Products' },
          { value: 'hidden', label: 'Hidden', count: items.filter(filters.hidden).length },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'flagged' ? <Text style={[font.small, { color: colors.textMuted }]}>Flagged automatically: 1-star, phone numbers, or words like “fraud”. Check each one before hiding.</Text> : null}
      {rows.length ? null : (
        <Card>
          <Text style={[font.body, { color: colors.textMuted }]}>Nothing here.</Text>
        </Card>
      )}
      {rows.map((i) => (
        <Card key={i.key} style={{ gap: spacing.sm }}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Row>
              <Badge label={i.kind === 'doctor' ? 'DOCTOR' : 'PRODUCT'} tone={i.kind === 'doctor' ? 'info' : 'gold'} />
              <Text style={font.bodyStrong}>{i.subject}</Text>
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]}>{formatDate(i.date)}</Text>
          </Row>
          <Text style={[font.body, { color: colors.accent }]}>{'★'.repeat(i.rating)}{'☆'.repeat(5 - i.rating)} <Text style={{ color: colors.textMuted }}>· {i.author}</Text></Text>
          <Text style={font.body}>{i.comment}</Text>
          {i.reply ? (
            <View style={{ backgroundColor: colors.surfaceMuted, padding: spacing.sm, borderRadius: 8 }}>
              <Text style={[font.small, { color: colors.textMuted }]}>Doctor’s reply: {i.reply}</Text>
            </View>
          ) : null}
          <Row>
            {i.hidden ? <Button title="Restore" size="sm" variant="secondary" icon="eye-outline" onPress={() => i.toggle(false)} /> : <Button title="Hide" size="sm" variant="danger" icon="eye-off-outline" onPress={() => i.toggle(true)} />}
            <Button title={i.kind === 'doctor' ? 'Doctor' : 'Product'} size="sm" variant="ghost" onPress={() => router.push(i.kind === 'doctor' ? `/doctor/${i.subjectId}` : `/product/${i.subjectId}`)} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
