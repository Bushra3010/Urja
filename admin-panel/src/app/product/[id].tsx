import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { Columns, confirmAction, goBack, showMessage } from '@/components/common';
import { Button, Card, Chip, EmptyState, Header, Input, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, spacing } from '@/theme';
import { categories } from '@urja/shared/catalog';
import { discountPct, rupees } from '@urja/shared/format';
import type { Product } from '@urja/shared/types';

const blank = (): Product => ({
  id: `p-${Date.now().toString(36)}`,
  name: '',
  categoryId: 'medicines',
  shortDescription: '',
  description: '',
  benefits: [],
  usage: '',
  ingredients: [],
  price: 0,
  mrp: 0,
  size: '',
  rating: 0,
  reviewCount: 0,
  reviews: [],
  icon: 'leaf',
  tint: '#E3F0E8',
  inStock: false,
  tags: [],
  stock: 0,
  listed: true,
});

export default function ProductEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useAdmin();
  const existing = s.products.find((p) => p.id === id);
  const isNew = id === 'new';
  const [p, setP] = useState<Product | undefined>(() => (isNew ? blank() : existing ? structuredClone(existing) : undefined));
  const [price, setPrice] = useState(String(p?.price || ''));
  const [mrp, setMrp] = useState(String(p?.mrp || ''));
  const [stock, setStock] = useState(String(p?.stock ?? 0));
  const [lists, setLists] = useState({ benefits: p?.benefits.join('\n') ?? '', ingredients: p?.ingredients.join(', ') ?? '', tags: p?.tags.join(', ') ?? '' });
  const [error, setError] = useState('');

  if (!p) {
    return (
      <Screen>
        <Header title="Product" />
        <EmptyState icon="leaf-off" title="Product not found" action="All products" onAction={() => router.replace('/products')} />
      </Screen>
    );
  }
  const set = (x: Partial<Product>) => setP({ ...p, ...x });
  const split = (v: string, sep: RegExp) => v.split(sep).map((x) => x.trim()).filter(Boolean);

  const save = () => {
    const pr = Number(price);
    const m = Number(mrp) || pr;
    if (p.name.trim().length < 3) return setError('Enter a product name.');
    if (!p.shortDescription.trim()) return setError('Enter a one-line description.');
    if (!pr || pr < 1) return setError('Enter a selling price.');
    if (m < pr) return setError('MRP can’t be lower than the selling price.');
    if (!p.size.trim()) return setError('Enter the pack size (e.g. 60 capsules, 100 ml).');
    const cat = categories.find((c) => c.id === p.categoryId);
    s.saveProduct({
      ...p,
      name: p.name.trim(),
      price: pr,
      mrp: m,
      stock: Number(stock) || 0,
      benefits: split(lists.benefits, /\n/),
      ingredients: split(lists.ingredients, /,/),
      tags: split(lists.tags.toLowerCase(), /,/),
      icon: isNew ? cat?.icon ?? 'leaf' : p.icon,
      tint: isNew ? cat?.tint ?? p.tint : p.tint,
    });
    if (isNew) router.replace(`/product/${p.id}`);
    else showMessage('Saved', 'The store shows the new details now.');
  };

  return (
    <Screen>
      <Header title={isNew ? 'Add product' : p.name} subtitle={isNew ? 'New store product' : `${p.id} · ${p.reviews.length} reviews`} />
      {existing && existing.listed === false ? <Notice tone="warning" text="Hidden from the store. Customers can't find or order it." /> : null}
      <Columns>
        <Card style={{ gap: spacing.md }}>
          <Input label="Name" value={p.name} onChangeText={(v) => set({ name: v })} />
          <Text style={[font.smallStrong, { color: colors.textMuted }]}>Category</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {categories.map((c) => (
              <Chip key={c.id} label={c.name} selected={p.categoryId === c.id} onPress={() => set({ categoryId: c.id })} />
            ))}
          </Row>
          <Input label="One-line description" value={p.shortDescription} onChangeText={(v) => set({ shortDescription: v })} />
          <Input label="Full description" value={p.description} onChangeText={(v) => set({ description: v })} multiline />
          <Input label="Benefits (one per line)" value={lists.benefits} onChangeText={(v) => setLists({ ...lists, benefits: v })} multiline />
          <Input label="How to use" value={p.usage} onChangeText={(v) => set({ usage: v })} multiline />
          <Input label="Ingredients (comma separated)" value={lists.ingredients} onChangeText={(v) => setLists({ ...lists, ingredients: v })} />
          <Input label="Search tags (comma separated)" value={lists.tags} onChangeText={(v) => setLists({ ...lists, tags: v })} autoCapitalize="none" />
        </Card>
        <View style={{ gap: spacing.lg }}>
          <Card style={{ gap: spacing.md }}>
            <Text style={font.h3}>Price & stock</Text>
            <Row>
              <Input label="Selling price (₹)" value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} keyboardType="number-pad" style={{ flex: 1 }} />
              <Input label="MRP (₹)" value={mrp} onChangeText={(v) => setMrp(v.replace(/\D/g, ''))} keyboardType="number-pad" style={{ flex: 1 }} />
            </Row>
            {Number(mrp) > Number(price) && Number(price) ? <Text style={[font.small, { color: colors.success }]}>Shows as {discountPct(Number(price), Number(mrp))}% off</Text> : null}
            <Input label="Pack size" value={p.size} onChangeText={(v) => set({ size: v })} placeholder="60 capsules" />
            <Input label="Units in stock" value={stock} onChangeText={(v) => setStock(v.replace(/\D/g, ''))} keyboardType="number-pad" />
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={font.body}>Plain packaging</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>Ship with no product name outside.</Text>
              </View>
              <Switch value={!!p.discreet} onValueChange={(v) => set({ discreet: v })} trackColor={{ true: colors.primary }} accessibilityLabel="Plain packaging" />
            </Row>
          </Card>
          {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
          <Button title={isNew ? 'Add to store' : 'Save changes'} onPress={save} />
          {existing ? (
            <>
              <SectionHeader title="Visibility" />
              <Card style={{ gap: spacing.sm }}>
                <Text style={[font.small, { color: colors.textMuted }]}>Selling at {rupees(existing.price)} · {existing.stock ?? 0} in stock · ★ {existing.rating.toFixed(1)} ({existing.reviewCount})</Text>
                {existing.listed === false ? (
                  <Button title="List in store" variant="secondary" icon="eye-outline" onPress={() => s.setProductListed(existing.id, true)} />
                ) : (
                  <Button title="Hide from store" variant="danger" icon="eye-off-outline" onPress={() => confirmAction('Hide this product?', 'Customers won’t see it. Doctors’ prescriptions that name it still show the medicine, without a buy button.', 'Hide', () => s.setProductListed(existing.id, false), true)} />
                )}
              </Card>
            </>
          ) : null}
        </View>
      </Columns>
      <Button title="Back to products" variant="ghost" onPress={() => goBack('/products')} />
    </Screen>
  );
}
