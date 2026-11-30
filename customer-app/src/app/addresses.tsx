import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AddressForm } from '@/components/AddressForm';
import { confirmAction } from '@/components/domain';
import { Button, Card, EmptyState, Header, Icon, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, font } from '@/theme';
import type { Address } from '@/types';

export default function Addresses() {
  const t = useT();
  const { addresses, removeAddress, user } = useApp();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);

  return (
    <Screen>
      <Header title={t('savedAddresses')} right={<Button size="sm" icon="plus" title="Add" onPress={() => setEditing('new')} />} />
      {editing ? (
        <Card>
          <AddressForm
            initial={editing === 'new' ? undefined : editing}
            defaults={{ name: user?.name, phone: user?.phone }}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        </Card>
      ) : null}
      {addresses.map((a) => (
        <Card key={a.id}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name={a.label === 'Work' ? 'briefcase-outline' : 'home-outline'} size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={font.bodyStrong}>{a.label} · {a.name}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(', ')}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{a.phone}</Text>
            </View>
            <Pressable onPress={() => setEditing(a)} hitSlop={8} accessibilityLabel="Edit address">
              <Icon name="pencil-outline" size={20} color={colors.primary} />
            </Pressable>
            <Pressable onPress={() => confirmAction('Delete address', 'Remove this address?', t('remove'), () => removeAddress(a.id))} hitSlop={8} accessibilityLabel="Delete address">
              <Icon name="trash-can-outline" size={20} color={colors.danger} />
            </Pressable>
          </Row>
        </Card>
      ))}
      {!addresses.length && !editing ? <EmptyState icon="map-marker-outline" title="No saved addresses" action="Add address" onAction={() => setEditing('new')} /> : null}
    </Screen>
  );
}
