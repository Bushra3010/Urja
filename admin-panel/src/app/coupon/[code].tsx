import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { couponText } from '@/components/admin';
import { goBack } from '@/components/common';
import { Button, Card, Chip, EmptyState, Header, Input, Notice, Row, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import type { Coupon } from '@urja/shared/types';

export default function CouponEdit() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const s = useAdmin();
  const isNew = code === 'new';
  const existing = s.coupons.find((c) => c.code === code);
  const [c, setC] = useState<Coupon | undefined>(() => (isNew ? { code: '', description: '', type: 'percent', value: 10, minOrder: 499, active: true, usedCount: 0 } : existing));
  const [nums, setNums] = useState({ value: String(c?.value ?? ''), minOrder: String(c?.minOrder ?? ''), maxDiscount: String(c?.maxDiscount ?? '') });
  const [error, setError] = useState('');

  if (!c) {
    return (
      <Screen>
        <Header title="Coupon" />
        <EmptyState icon="ticket-percent-outline" title="Coupon not found" action="All coupons" onAction={() => router.replace('/marketing')} />
      </Screen>
    );
  }

  const draft: Coupon = { ...c, value: Number(nums.value) || 0, minOrder: Number(nums.minOrder) || 0, maxDiscount: c.type === 'percent' && Number(nums.maxDiscount) ? Number(nums.maxDiscount) : undefined };

  const save = () => {
    if (draft.validTill && !/^\d{4}-\d{2}-\d{2}$/.test(draft.validTill)) return setError('Valid till must be a date like 2026-12-31, or empty.');
    const r = s.saveCoupon({ ...draft, description: draft.description.trim() || couponText(draft) }, isNew ? undefined : existing?.code);
    if (!r.ok) return setError(r.error);
    router.replace({ pathname: '/marketing', params: { view: 'coupons' } });
  };

  return (
    <Screen>
      <Header title={isNew ? 'New coupon' : c.code} subtitle={isNew ? 'Customers enter the code at checkout' : `Used ${c.usedCount ?? 0} times`} />
      <Card style={{ gap: spacing.md, maxWidth: 640 }}>
        <Input label="Code" value={c.code} onChangeText={(v) => setC({ ...c, code: v.toUpperCase().replace(/[^A-Z0-9]/g, '') })} autoCapitalize="characters" maxLength={16} placeholder="SUMMER15" />
        <Row>
          <Chip label="Percent off" selected={c.type === 'percent'} onPress={() => setC({ ...c, type: 'percent' })} />
          <Chip label="Flat ₹ off" selected={c.type === 'flat'} onPress={() => setC({ ...c, type: 'flat' })} />
        </Row>
        <Row>
          <Input label={c.type === 'percent' ? 'Discount %' : 'Discount ₹'} value={nums.value} onChangeText={(v) => setNums({ ...nums, value: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
          <Input label="Minimum order ₹" value={nums.minOrder} onChangeText={(v) => setNums({ ...nums, minOrder: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
        </Row>
        {c.type === 'percent' ? <Input label="Maximum discount ₹ (optional)" value={nums.maxDiscount} onChangeText={(v) => setNums({ ...nums, maxDiscount: v.replace(/\D/g, '') })} keyboardType="number-pad" /> : null}
        <Input label="Valid till (YYYY-MM-DD, optional)" value={c.validTill ?? ''} onChangeText={(v) => setC({ ...c, validTill: v.trim() || undefined })} placeholder="2026-12-31" />
        <Input label="Description shown to customers (optional)" value={c.description} onChangeText={(v) => setC({ ...c, description: v })} placeholder={couponText(draft)} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={font.body}>First order only</Text>
          <Switch value={!!c.firstOrderOnly} onValueChange={(v) => setC({ ...c, firstOrderOnly: v })} trackColor={{ true: colors.primary }} accessibilityLabel="First order only" />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={font.body}>Active</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>Paused coupons are rejected at checkout.</Text>
          </View>
          <Switch value={c.active !== false} onValueChange={(v) => setC({ ...c, active: v })} trackColor={{ true: colors.primary }} accessibilityLabel="Active" />
        </Row>
        <Notice icon="ticket-percent-outline" text={`Preview: ${couponText(draft)}${c.firstOrderOnly ? ', first order only' : ''}.`} />
        {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="ghost" onPress={() => goBack('/marketing')} />
          <Button title={isNew ? 'Create coupon' : 'Save'} onPress={save} />
        </Row>
      </Card>
    </Screen>
  );
}
