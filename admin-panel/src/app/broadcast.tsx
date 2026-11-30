import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { confirmAction, goBack, showMessage } from '@/components/common';
import { Button, Card, Chip, Header, Icon, Input, Notice, Row, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, radius, spacing } from '@/theme';
import type { Broadcast } from '@urja/shared/types';

export default function NewBroadcast() {
  const s = useAdmin();
  const [audience, setAudience] = useState<Broadcast['audience']>('all_customers');
  const [cityId, setCityId] = useState(s.cities[0]?.id);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const city = s.cities.find((c) => c.id === cityId);
  const count =
    audience === 'doctors' ? s.accounts.filter((a) => a.status === 'active').length : s.customers.filter((c) => c.status === 'active' && (audience === 'all_customers' || c.city === city?.name)).length;
  const who = audience === 'doctors' ? 'doctors' : audience === 'city' ? `customers in ${city?.name}` : 'customers';

  const send = () => {
    if (!title.trim() || !body.trim()) return setError('Enter a title and a message.');
    confirmAction('Send this notification?', `It goes to ${count} ${who} straight away and can't be recalled.`, 'Send', () => {
      const r = s.sendBroadcast({ audience, cityId: audience === 'city' ? cityId : undefined, title, body });
      if (!r.ok) return setError(r.error);
      showMessage('Sent', `Delivered to ${r.recipients} ${who}.`);
      router.replace({ pathname: '/marketing', params: { view: 'broadcasts' } });
    });
  };

  return (
    <Screen>
      <Header title="New notification" subtitle="Push notification + in-app inbox" />
      <Card style={{ gap: spacing.md, maxWidth: 640 }}>
        <Text style={[font.smallStrong, { color: colors.textMuted }]}>Send to</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip label="All customers" selected={audience === 'all_customers'} onPress={() => setAudience('all_customers')} />
          <Chip label="Customers in a city" selected={audience === 'city'} onPress={() => setAudience('city')} />
          <Chip label="All doctors" selected={audience === 'doctors'} onPress={() => setAudience('doctors')} />
        </Row>
        {audience === 'city' ? (
          <Row style={{ flexWrap: 'wrap' }}>
            {s.cities.map((c) => (
              <Chip key={c.id} label={c.name} selected={cityId === c.id} onPress={() => setCityId(c.id)} />
            ))}
          </Row>
        ) : null}
        <Input label="Title" value={title} onChangeText={(v) => { setTitle(v); setError(''); }} maxLength={50} placeholder="Monsoon wellness week" />
        <Input label="Message" value={body} onChangeText={(v) => { setBody(v); setError(''); }} maxLength={160} multiline placeholder="What should people know or do?" />
        <Text style={[font.tiny, { color: colors.textFaint }]}>{body.length}/160 · Never include medical details or anything personal: these show on lock screens.</Text>

        <View style={{ backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: spacing.md, gap: 4 }}>
          <Row>
            <Icon name="leaf" size={16} color={colors.primary} />
            <Text style={[font.tiny, { color: colors.textMuted }]}>URJA · now</Text>
          </Row>
          <Text style={font.bodyStrong}>{title || 'Title'}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{body || 'Your message appears here.'}</Text>
        </View>
        <Notice icon="account-multiple-outline" text={`Will reach ${count} ${who}. Blocked customers and suspended doctors are left out.`} />
        {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="ghost" onPress={() => goBack('/marketing')} />
          <Button title="Send" icon="send" onPress={send} />
        </Row>
      </Card>
    </Screen>
  );
}
