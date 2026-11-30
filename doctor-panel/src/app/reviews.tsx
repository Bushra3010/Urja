import { useState } from 'react';
import { Text, View } from 'react-native';

import { Badge, Button, Card, Header, Icon, Input, Rating, Row, Screen } from '@/components/ui';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate } from '@urja/shared/format';

export default function Reviews() {
  const me = useMe();
  const { reviews, replyToReview } = useDoctor();
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => r.rating === s).length }));

  return (
    <Screen>
      <Header title="Reviews" subtitle={`${me.rating.toFixed(1)} average · ${me.reviewCount} reviews`} />
      <Card style={{ gap: spacing.sm }}>
        {dist.map(({ s, n }) => (
          <Row key={s}>
            <Text style={[font.smallStrong, { width: 14 }]}>{s}</Text>
            <Icon name="star" size={14} color={colors.accent} />
            <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceMuted, overflow: 'hidden' }}>
              <View style={{ width: `${reviews.length ? (n / reviews.length) * 100 : 0}%`, height: 8, backgroundColor: colors.accent }} />
            </View>
            <Text style={[font.small, { color: colors.textMuted, width: 24, textAlign: 'right' }]}>{n}</Text>
          </Row>
        ))}
        <Text style={[font.small, { color: colors.textFaint }]}>Showing recent reviews. Patient surnames are shortened for privacy.</Text>
      </Card>
      {reviews.map((r) => (
        <Card key={r.id} style={{ gap: spacing.sm }}>
          <Row>
            <Text style={[font.bodyStrong, { flex: 1 }]}>{r.patientName}</Text>
            <Rating value={r.rating} />
          </Row>
          <Text style={[font.small, { color: colors.textMuted }]}>{formatDate(r.date)}</Text>
          <Text style={font.body}>{r.comment}</Text>
          {r.reply ? (
            <View style={{ backgroundColor: colors.primaryLight, padding: spacing.md, borderRadius: 10, gap: 2 }}>
              <Badge label="YOUR REPLY" tone="success" />
              <Text style={font.body}>{r.reply}</Text>
            </View>
          ) : open === r.id ? (
            <>
              <Input multiline placeholder="Write a public reply (no medical details)" value={draft} onChangeText={setDraft} />
              <Row>
                <Button title="Cancel" variant="ghost" size="sm" onPress={() => setOpen(null)} style={{ flex: 1 }} />
                <Button
                  title="Post reply"
                  size="sm"
                  disabled={!draft.trim()}
                  onPress={() => {
                    replyToReview(r.id, draft.trim());
                    setOpen(null);
                    setDraft('');
                  }}
                  style={{ flex: 1 }}
                />
              </Row>
            </>
          ) : (
            <Button title="Reply" icon="reply" variant="ghost" size="sm" onPress={() => { setOpen(r.id); setDraft(''); }} style={{ alignSelf: 'flex-start' }} />
          )}
        </Card>
      ))}
    </Screen>
  );
}
