/** Admin helpers that need the store: name lookups and the "give a reason" panel. */
import { useState } from 'react';
import { Text, View } from 'react-native';

import { rupees } from '@urja/shared/format';
import type { Coupon } from '@urja/shared/types';
import type { Result } from '@/store/AdminStore';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { Button, Card, Chip, Input, Row } from './ui';

export function useNames() {
  const { doctors, clinics, cities, customers } = useAdmin();
  return {
    doctor: (id?: string) => doctors.find((d) => d.id === id)?.name ?? '—',
    clinic: (id?: string) => clinics.find((c) => c.id === id)?.name.replace(/^URJA\s+/, '') ?? '',
    city: (id?: string) => cities.find((c) => c.id === id)?.name ?? '',
    customer: (id?: string) => customers.find((c) => c.id === id),
  };
}

/** Inline panel for actions that need a written reason (cancel, reject, block). */
export function ReasonForm({
  title,
  body,
  presets = [],
  placeholder = 'Reason',
  confirmLabel,
  danger,
  optional,
  onSubmit,
  onClose,
}: {
  title: string;
  body?: string;
  presets?: string[];
  placeholder?: string;
  confirmLabel: string;
  danger?: boolean;
  optional?: boolean;
  onSubmit: (reason: string) => Result | void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    if (!optional && !text.trim()) return setError('Please give a reason. It is shown to the people affected.');
    const r = onSubmit(text.trim());
    if (r && !r.ok) return setError(r.error);
    onClose();
  };
  return (
    <Card style={{ gap: spacing.md, borderColor: danger ? colors.danger : colors.primary, borderWidth: 1.5 }}>
      <Text style={font.h3}>{title}</Text>
      {body ? <Text style={[font.small, { color: colors.textMuted }]}>{body}</Text> : null}
      {presets.length ? (
        <Row style={{ flexWrap: 'wrap' }}>
          {presets.map((p) => (
            <Chip key={p} label={p} selected={text === p} onPress={() => setText(p)} />
          ))}
        </Row>
      ) : null}
      <Input value={text} onChangeText={(t) => { setText(t); setError(''); }} placeholder={placeholder} error={error} multiline />
      <View style={{ flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' }}>
        <Button title="Back" variant="ghost" size="sm" onPress={onClose} />
        <Button title={confirmLabel} variant={danger ? 'danger' : 'primary'} size="sm" onPress={submit} />
      </View>
    </Card>
  );
}

export const couponText = (c: Coupon) =>
  `${c.type === 'percent' ? `${c.value}% off` : `${rupees(c.value)} off`} above ${rupees(c.minOrder)}${c.maxDiscount ? ` (max ${rupees(c.maxDiscount)})` : ''}`;
