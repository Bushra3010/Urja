import { useState } from 'react';
import { View } from 'react-native';

import { useApp } from '@/store/AppStore';
import { spacing } from '@/theme';
import type { Address } from '@/types';
import { Button, Chip, Input, Notice, Row } from './ui';

export function AddressForm({
  initial,
  defaults,
  onSaved,
  onCancel,
}: {
  initial?: Address;
  defaults?: { name?: string; phone?: string };
  onSaved?: (id: string) => void;
  onCancel?: () => void;
}) {
  const { saveAddress } = useApp();
  const [f, setF] = useState({
    label: initial?.label ?? 'Home',
    name: initial?.name ?? defaults?.name ?? '',
    phone: initial?.phone ?? defaults?.phone ?? '',
    line1: initial?.line1 ?? '',
    line2: initial?.line2 ?? '',
    city: initial?.city ?? '',
    state: initial?.state ?? 'Maharashtra',
    pincode: initial?.pincode ?? '',
  });
  const [error, setError] = useState<string>();
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  const save = () => {
    if (f.name.trim().length < 2) return setError('Enter the receiver’s name');
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setError('Enter a valid 10-digit mobile number');
    if (f.line1.trim().length < 5) return setError('Enter house / building and street');
    if (!f.city.trim()) return setError('Enter city');
    if (!/^\d{6}$/.test(f.pincode)) return setError('Enter a valid 6-digit PIN code');
    setError(undefined);
    onSaved?.(saveAddress({ ...f, id: initial?.id, line2: f.line2 || undefined }));
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Row>
        {['Home', 'Work', 'Other'].map((l) => (
          <Chip key={l} label={l} selected={f.label === l} onPress={() => set('label')(l)} />
        ))}
      </Row>
      <Input label="Receiver name" value={f.name} onChangeText={set('name')} />
      <Input label="Mobile" value={f.phone} keyboardType="phone-pad" maxLength={10} onChangeText={(v) => set('phone')(v.replace(/\D/g, ''))} />
      <Input label="House no., building, street" value={f.line1} onChangeText={set('line1')} />
      <Input label="Area / landmark (optional)" value={f.line2} onChangeText={set('line2')} />
      <Row>
        <Input style={{ flex: 1 }} label="City" value={f.city} onChangeText={set('city')} />
        <Input style={{ flex: 1 }} label="PIN code" value={f.pincode} keyboardType="number-pad" maxLength={6} onChangeText={(v) => set('pincode')(v.replace(/\D/g, ''))} />
      </Row>
      <Input label="State" value={f.state} onChangeText={set('state')} />
      {error ? <Notice tone="danger" text={error} /> : null}
      <Row>
        {onCancel ? <Button style={{ flex: 1 }} variant="ghost" title="Cancel" onPress={onCancel} /> : null}
        <Button style={{ flex: 1 }} title="Save address" onPress={save} />
      </Row>
    </View>
  );
}
