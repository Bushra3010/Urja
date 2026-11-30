import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { confirmAction } from '@/components/domain';
import { Avatar, Button, Card, Chip, EmptyState, Header, Icon, Input, Notice, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import type { Patient } from '@/types';
import { initials } from '@/utils/format';

export default function Family() {
  const t = useT();
  const { family, saveFamilyMember, removeFamilyMember } = useApp();
  const [editing, setEditing] = useState<Partial<Patient> | null>(null);
  const [error, setError] = useState<string>();

  const save = () => {
    if (!editing) return;
    const age = Number(editing.age);
    if (!editing.name || editing.name.trim().length < 2 || !(age > 0 && age < 120)) return setError('Enter a valid name and age');
    saveFamilyMember({ id: editing.id, name: editing.name.trim(), age, gender: editing.gender ?? 'other', relation: editing.relation ?? 'other', phone: editing.phone });
    setEditing(null);
    setError(undefined);
  };

  return (
    <Screen>
      <Header title={t('familyMembers')} right={<Button size="sm" icon="plus" title="Add" onPress={() => setEditing({ gender: 'female', relation: 'spouse' })} />} />
      <Notice text="Book appointments and keep separate medical records for each family member." />
      {editing ? (
        <Card style={{ gap: spacing.md }}>
          <Input label={t('fullName')} value={editing.name ?? ''} onChangeText={(v) => setEditing({ ...editing, name: v })} />
          <Input label="Age" value={editing.age ? String(editing.age) : ''} keyboardType="number-pad" maxLength={3} onChangeText={(v) => setEditing({ ...editing, age: Number(v.replace(/\D/g, '')) || undefined })} />
          <Row style={{ flexWrap: 'wrap' }}>
            {(['male', 'female', 'other'] as const).map((g) => <Chip key={g} label={g} selected={editing.gender === g} onPress={() => setEditing({ ...editing, gender: g })} />)}
          </Row>
          <Row style={{ flexWrap: 'wrap' }}>
            {(['self', 'spouse', 'child', 'parent', 'other'] as const).map((r) => <Chip key={r} label={r} selected={editing.relation === r} onPress={() => setEditing({ ...editing, relation: r })} />)}
          </Row>
          {error ? <Notice tone="danger" text={error} /> : null}
          <Row>
            <Button style={{ flex: 1 }} variant="ghost" title={t('cancel')} onPress={() => setEditing(null)} />
            <Button style={{ flex: 1 }} title={t('save')} onPress={save} />
          </Row>
        </Card>
      ) : null}
      {family.length ? (
        family.map((p) => (
          <Card key={p.id}>
            <Row>
              <Avatar label={initials(p.name)} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong}>{p.name}</Text>
                <Text style={[font.small, { color: colors.textMuted, textTransform: 'capitalize' }]}>{p.relation} · {p.age} yrs · {p.gender}</Text>
              </View>
              <Pressable onPress={() => setEditing(p)} hitSlop={8} accessibilityLabel="Edit">
                <Icon name="pencil-outline" size={20} color={colors.primary} />
              </Pressable>
              {p.relation !== 'self' ? (
                <Pressable onPress={() => confirmAction('Remove member', `Remove ${p.name}?`, t('remove'), () => removeFamilyMember(p.id))} hitSlop={8} accessibilityLabel="Remove">
                  <Icon name="trash-can-outline" size={20} color={colors.danger} />
                </Pressable>
              ) : null}
            </Row>
          </Card>
        ))
      ) : !editing ? (
        <EmptyState icon="account-group-outline" title="No family members yet" />
      ) : null}
    </Screen>
  );
}
