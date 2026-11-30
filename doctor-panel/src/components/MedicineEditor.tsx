/** Editable list of prescription medicines with quick picks for frequency, timing and duration. */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { products } from '@urja/shared/catalog';
import type { MedicineTiming, PrescriptionMedicine } from '@urja/shared/types';
import { colors, font, radius, spacing } from '@/theme';
import { Badge, Button, Card, Chip, Icon, Input, Row } from './ui';

export const timingLabel: Record<MedicineTiming, string> = {
  empty_stomach: 'Empty stomach',
  before_food: 'Before food',
  after_food: 'After food',
  with_food: 'With food',
  bedtime: 'At bedtime',
};

const FREQ = ['1-0-1', '1-1-1', '1-0-0', '0-0-1', '0-1-0', 'SOS'];
const DAYS = [7, 15, 30, 45, 60];
/** Store products a doctor can prescribe (patients can order them in one tap). */
const storeMeds = products.filter((p) => p.categoryId === 'medicines' || p.categoryId === 'sexual-wellness' || p.categoryId === 'wellness');

/** Starting dose from the pack type; the doctor adjusts it. */
const defaultDose = (size: string) => {
  const s = size.toLowerCase();
  if (s.includes('capsule')) return '1 capsule';
  if (s.includes('tablet')) return '1 tablet';
  if (s.includes('ml')) return '10 ml';
  if (/\d+\s*g\b/.test(s)) return '1 tsp (3 g)';
  return '1 dose';
};

const blank = (): PrescriptionMedicine => ({ name: '', dose: '1 tablet', frequency: '1-0-1', timing: 'after_food', anupana: 'Warm water', durationDays: 30 });

export function MedicineEditor({ value, onChange }: { value: PrescriptionMedicine[]; onChange: (v: PrescriptionMedicine[]) => void }) {
  const [picking, setPicking] = useState(false);
  const update = (i: number, p: Partial<PrescriptionMedicine>) => onChange(value.map((m, j) => (j === i ? { ...m, ...p } : m)));
  const remove = (i: number) => onChange(value.filter((_, j) => j !== i));

  return (
    <View style={{ gap: spacing.md }}>
      {value.map((m, i) => (
        <Card key={i} style={{ gap: spacing.sm }}>
          <Row>
            <Text style={[font.tiny, { color: colors.textMuted, flex: 1 }]}>MEDICINE {i + 1}</Text>
            {m.productId ? <Badge label="URJA STORE" tone="gold" /> : null}
            <Pressable onPress={() => remove(i)} accessibilityLabel={`Remove medicine ${i + 1}`} hitSlop={8}>
              <Icon name="trash-can-outline" size={20} color={colors.danger} />
            </Pressable>
          </Row>
          <Input placeholder="Medicine name" value={m.name} onChangeText={(name) => update(i, { name, productId: undefined })} />
          <Row>
            <Input style={{ flex: 1 }} label="Dose" value={m.dose} onChangeText={(dose) => update(i, { dose })} />
            <Input style={{ flex: 1 }} label="With (anupana)" value={m.anupana ?? ''} onChangeText={(anupana) => update(i, { anupana })} />
          </Row>
          <Text style={[font.smallStrong, { color: colors.textMuted }]}>Frequency (morning-noon-night)</Text>
          <Row style={{ flexWrap: 'wrap' }} gap={6}>
            {FREQ.map((f) => (
              <Chip key={f} label={f} selected={m.frequency === f} onPress={() => update(i, { frequency: f })} />
            ))}
          </Row>
          <Row style={{ flexWrap: 'wrap' }} gap={6}>
            {(Object.keys(timingLabel) as MedicineTiming[]).map((k) => (
              <Chip key={k} label={timingLabel[k]} selected={m.timing === k} onPress={() => update(i, { timing: k })} />
            ))}
          </Row>
          <Row style={{ flexWrap: 'wrap' }} gap={6}>
            {DAYS.map((d) => (
              <Chip key={d} label={`${d} days`} selected={m.durationDays === d} onPress={() => update(i, { durationDays: d })} />
            ))}
          </Row>
        </Card>
      ))}

      {picking ? (
        <Card style={{ gap: spacing.sm }}>
          <Row>
            <Text style={[font.bodyStrong, { flex: 1 }]}>Add from URJA store</Text>
            <Pressable onPress={() => setPicking(false)} hitSlop={8} accessibilityLabel="Close">
              <Icon name="close" size={20} />
            </Pressable>
          </Row>
          <ScrollView style={{ maxHeight: 260 }} contentContainerStyle={{ gap: 4 }}>
            {storeMeds.map((p) => (
              <Pressable
                key={p.id}
                style={styles.pick}
                onPress={() => {
                  onChange([...value, { ...blank(), name: p.name, productId: p.id, dose: defaultDose(p.size) }]);
                  setPicking(false);
                }}
              >
                <Icon name={p.icon} size={20} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={font.bodyStrong}>{p.name}</Text>
                  <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={1}>{p.shortDescription} · {p.size}</Text>
                </View>
                {!p.inStock ? <Badge label="OUT OF STOCK" tone="warning" /> : null}
              </Pressable>
            ))}
          </ScrollView>
        </Card>
      ) : null}

      <Row>
        <Button title="From URJA store" icon="storefront-outline" variant="secondary" size="sm" onPress={() => setPicking(true)} style={{ flex: 1 }} />
        <Button title="Other medicine" icon="plus" variant="outline" size="sm" onPress={() => onChange([...value, blank()])} style={{ flex: 1 }} />
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  pick: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
});
