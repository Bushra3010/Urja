import { useState } from 'react';
import { Linking, Text } from 'react-native';

import { Button, Card, Chip, Divider, Header, Input, ListItem, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { colors, font } from '@/theme';

const TOPICS = ['Add a clinic location', 'Change name / registration', 'Payout or bank details', 'Technical problem', 'Other'];

export default function Support() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  return (
    <Screen>
      <Header title="Help & support" subtitle="URJA doctor relations team" />
      <Card padded={false}>
        <ListItem icon="phone-outline" title="Call doctor support" subtitle="+91 20 4000 9000 · 9 am – 8 pm" onPress={() => Linking.openURL('tel:+912040009000')} />
        <Divider />
        <ListItem icon="whatsapp" title="WhatsApp" subtitle="Quick help with the app" onPress={() => Linking.openURL('https://wa.me/912040009000')} />
        <Divider />
        <ListItem icon="email-outline" title="partners@urja.health" onPress={() => Linking.openURL('mailto:partners@urja.health')} />
      </Card>
      <SectionHeader title="Send a request to URJA Admin" />
      <Row style={{ flexWrap: 'wrap' }}>
        {TOPICS.map((t) => (
          <Chip key={t} label={t} selected={topic === t} onPress={() => setTopic(t)} />
        ))}
      </Row>
      <Input multiline placeholder="Describe what you need (don’t include patient details)" value={msg} onChangeText={setMsg} style={{ minHeight: 100 }} />
      {sent ? <Notice tone="success" icon="check-circle-outline" text={`Request ${sent} sent. Admin usually replies within one working day.`} /> : null}
      <Button
        title="Send request"
        disabled={!msg.trim()}
        onPress={() => {
          setSent(`SR-${Math.floor(1000 + Math.random() * 9000)}`);
          setMsg('');
        }}
      />
      <Text style={[font.small, { color: colors.textFaint }]}>Requests will appear in the Admin Panel (Phase 4).</Text>
    </Screen>
  );
}
