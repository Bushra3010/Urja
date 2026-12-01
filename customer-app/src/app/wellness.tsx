/** Sexual Wellness & Health Education — private, stigma-free information + doctor guidance. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DoctorCard, showMessage } from '@/components/domain';
import { Badge, Button, Card, Chip, Header, Icon, Input, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { articles, doctors, faqs, mythsFacts } from '@/data/catalog';
import { colors, ff, font, radius, spacing } from '@/theme';
import type { Article } from '@/types';

const videos = [
  { id: 'v1', title: 'Men’s vitality: an Ayurvedic view', mins: 6 },
  { id: 'v2', title: 'Women’s hormonal health basics', mins: 8 },
  { id: 'v3', title: 'Stress, sleep & intimacy', mins: 5 },
];

export default function Wellness() {
  const [topic, setTopic] = useState<Article['topic'] | 'all'>('all');
  const [enquiry, setEnquiry] = useState('');
  const [sent, setSent] = useState(false);
  const experts = doctors.filter((d) => /sexual|men|women/i.test(d.specialization));
  const list = articles.filter((a) => topic === 'all' || a.topic === topic);

  return (
    <Screen>
      <Header title="Sexual wellness" subtitle="Private · judgement-free · doctor-reviewed" />
      <Notice tone="success" icon="incognito" text="Everything here is private. Enquiries and consultations are confidential and never shown on shared screens or notifications." />

      <Row style={{ flexWrap: 'wrap' }}>
        <Chip label="All" selected={topic === 'all'} onPress={() => setTopic('all')} />
        <Chip label="Male health" icon="gender-male" selected={topic === 'male'} onPress={() => setTopic('male')} />
        <Chip label="Female health" icon="gender-female" selected={topic === 'female'} onPress={() => setTopic('female')} />
        <Chip label="Awareness" icon="lightbulb-on-outline" selected={topic === 'awareness'} onPress={() => setTopic('awareness')} />
      </Row>

      <SectionHeader title="Health articles" />
      {list.map((a) => (
        <Card key={a.id} onPress={() => router.push(`/article/${a.id}`)} style={{ gap: spacing.xs }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={a.topic.toUpperCase()} tone="neutral" />
            <Text style={[font.small, { color: colors.textMuted }]}>{a.readMinutes} min read</Text>
          </Row>
          <Text style={font.bodyStrong}>{a.title}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{a.summary}</Text>
        </Card>
      ))}

      <SectionHeader title="Educational videos" />
      {videos.map((v) => (
        <Card key={v.id} onPress={() => showMessage(v.title, 'Video player will stream from the content library in the development phase.')}>
          <Row>
            <View style={{ width: 64, height: 46, borderRadius: radius.sm, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="play" size={24} color="#fff" />
            </View>
            <Text style={[font.bodyStrong, { flex: 1 }]}>{v.title}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>{v.mins} min</Text>
          </Row>
        </Card>
      ))}

      <SectionHeader title="Myth vs fact" />
      {mythsFacts.map((m) => (
        <Card key={m.myth} style={{ gap: spacing.sm }}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name="close-circle" size={18} color={colors.danger} />
            <Text style={[font.small, { flex: 1 }]}><Text style={{ fontWeight: '700', fontFamily: ff('700') }}>Myth: </Text>{m.myth}</Text>
          </Row>
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name="check-circle" size={18} color={colors.success} />
            <Text style={[font.small, { flex: 1 }]}><Text style={{ fontWeight: '700', fontFamily: ff('700') }}>Fact: </Text>{m.fact}</Text>
          </Row>
        </Card>
      ))}

      <SectionHeader title="Doctor guidance" />
      {experts.map((d) => <DoctorCard key={d.id} doctor={d} />)}

      <SectionHeader title="FAQs" />
      {faqs.slice(0, 3).map((f) => (
        <Card key={f.q} style={{ gap: 4 }}>
          <Text style={font.bodyStrong}>{f.q}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{f.a}</Text>
        </Card>
      ))}

      <SectionHeader title="Private enquiry" />
      <Card style={{ gap: spacing.md }}>
        <Text style={[font.small, { color: colors.textMuted }]}>Ask a question anonymously. A doctor will reply in your inbox within 24 hours.</Text>
        <Input value={enquiry} onChangeText={setEnquiry} multiline placeholder="Your question (kept confidential)" inputStyle={{ minHeight: 90, textAlignVertical: 'top' }} />
        {sent ? <Notice tone="success" text="Sent privately. You’ll get a notification when the doctor replies." /> : null}
        <Button icon="lock-outline" title="Send privately" disabled={enquiry.trim().length < 10} onPress={() => { setSent(true); setEnquiry(''); }} />
      </Card>
      <Pressable onPress={() => router.push({ pathname: '/shop', params: { category: 'sexual-wellness' } })}>
        <Text style={[font.bodyStrong, { color: colors.primary, textAlign: 'center' }]}>Browse sexual wellness products →</Text>
      </Pressable>
    </Screen>
  );
}
