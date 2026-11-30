import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { showMessage } from '@/components/domain';
import { Button, Card, Chip, Divider, Header, Icon, Input, ListItem, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { faqs, supportContacts } from '@/data/catalog';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import { newId } from '@/utils/format';

type FormKind = 'enquiry' | 'complaint' | 'feedback';

export default function Support() {
  const { user } = useApp();
  const [open, setOpen] = useState<number | null>(0);
  const [kind, setKind] = useState<FormKind>('enquiry');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(0);
  const [ticket, setTicket] = useState<string>();

  const submit = () => {
    if (message.trim().length < 10) return showMessage('Please describe your request (at least 10 characters).');
    const id = newId(kind === 'complaint' ? 'CMP' : kind === 'feedback' ? 'FDB' : 'ENQ');
    setTicket(id);
    setSubject('');
    setMessage('');
    setRating(0);
  };

  return (
    <Screen>
      <Header title="Help & support" subtitle="We usually respond within 2 hours" />

      <Row gap={spacing.md}>
        <Button style={{ flex: 1 }} icon="phone" title="Call us" onPress={() => Linking.openURL(`tel:${supportContacts.phone}`)} />
        <Button style={{ flex: 1, backgroundColor: '#25D366', borderColor: '#25D366' }} icon="whatsapp" title="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${supportContacts.whatsapp}?text=${encodeURIComponent('Hello URJA, I need help with')}`)} />
      </Row>
      <Card padded={false}>
        <ListItem icon="email-outline" title="Email us" subtitle={supportContacts.email} onPress={() => Linking.openURL(`mailto:${supportContacts.email}`)} />
        <Divider />
        <ListItem icon="clock-outline" title="Support hours" subtitle="Mon–Sat, 9 am – 8 pm" />
      </Card>

      <SectionHeader title="Frequently asked questions" />
      <Card padded={false}>
        {faqs.map((f, i) => (
          <View key={f.q}>
            {i > 0 ? <Divider /> : null}
            <Pressable onPress={() => setOpen(open === i ? null : i)} style={{ padding: spacing.lg, gap: spacing.xs }}>
              <Row>
                <Text style={[font.bodyStrong, { flex: 1 }]}>{f.q}</Text>
                <Icon name={open === i ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
              </Row>
              {open === i ? <Text style={[font.small, { color: colors.textMuted }]}>{f.a}</Text> : null}
            </Pressable>
          </View>
        ))}
      </Card>

      <SectionHeader title="Write to us" />
      <Row>
        <Chip label="Enquiry" selected={kind === 'enquiry'} onPress={() => setKind('enquiry')} />
        <Chip label="Complaint" selected={kind === 'complaint'} onPress={() => setKind('complaint')} />
        <Chip label="Feedback" selected={kind === 'feedback'} onPress={() => setKind('feedback')} />
      </Row>
      {ticket ? <Notice tone="success" icon="check-circle-outline" text={`Submitted. Your reference number is ${ticket}. We'll contact you on ${user?.phone ?? user?.email ?? 'your registered contact'}.`} /> : null}
      {kind === 'feedback' ? (
        <Row style={{ justifyContent: 'center' }} gap={spacing.md}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Pressable key={i} onPress={() => setRating(i)} accessibilityLabel={`${i} stars`}>
              <Icon name={i <= rating ? 'star' : 'star-outline'} size={34} color={colors.accent} />
            </Pressable>
          ))}
        </Row>
      ) : (
        <Input label="Subject" value={subject} onChangeText={setSubject} placeholder={kind === 'complaint' ? 'Order / appointment ID and issue' : 'How can we help?'} />
      )}
      <Input label="Message" value={message} onChangeText={setMessage} multiline inputStyle={{ minHeight: 100, textAlignVertical: 'top' }} />
      <Button title={kind === 'complaint' ? 'Register complaint' : kind === 'feedback' ? 'Send feedback' : 'Submit enquiry'} onPress={submit} />
    </Screen>
  );
}
