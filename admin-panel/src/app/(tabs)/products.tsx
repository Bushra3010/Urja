import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, View as RNView, Text } from 'react-native';

import { DataTable, PageHeader, Segmented } from '@/components/common';
import { Badge, Button, Input, Row, Screen } from '@/components/ui';
import { productImage } from '@/data/images';
import { useAdmin } from '@/store/AdminStore';
import { colors, font } from '@/theme';
import { categories } from '@urja/shared/catalog';
import { rupees } from '@urja/shared/format';
import { LOW_STOCK } from '@urja/shared/orders';
import type { Product } from '@urja/shared/types';

type View = 'all' | 'low' | 'unlisted';

export default function Products() {
  const { products, adjustStock } = useAdmin();
  const params = useLocalSearchParams<{ view?: View }>();
  const view: View = params.view ?? 'all';
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const isLow = (p: Product) => p.listed !== false && (p.stock ?? 0) <= LOW_STOCK;
  const rows = products.filter(
    (p) => (view === 'all' || (view === 'low' ? isLow(p) : p.listed === false)) && (!term || p.name.toLowerCase().includes(term) || p.tags.some((t) => t.includes(term))),
  );

  return (
    <Screen>
      <PageHeader title="Products" subtitle="Store catalogue, prices and stock." actions={<Button title="Add product" icon="plus" size="sm" onPress={() => router.push('/product/new')} />} />
      <Segmented
        options={[
          { value: 'all', label: 'All', count: products.length },
          { value: 'low', label: 'Low / out of stock', count: products.filter(isLow).length },
          { value: 'unlisted', label: 'Unlisted', count: products.filter((p) => p.listed === false).length },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />
      <Input icon="magnify" value={q} onChangeText={setQ} placeholder="Search products" autoCapitalize="none" />
      <Text style={[font.small, { color: colors.textMuted }]}>Low stock means {LOW_STOCK} units or fewer. Out-of-stock products stay visible but can’t be ordered.</Text>
      <DataTable<Product>
        rows={rows}
        rowKey={(p) => p.id}
        onRowPress={(p) => router.push(`/product/${p.id}`)}
        columns={[
          {
            key: 'name',
            title: 'Product',
            flex: 1.6,
            render: (p) => (
              <Row gap={10} style={{ flexShrink: 1 }}>
                <RNView style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#F4F5F3', alignItems: 'center', justifyContent: 'center' }}>
                  <Image source={productImage(p.id)} style={{ width: 34, height: 34 }} resizeMode="contain" />
                </RNView>
                <Text style={[font.bodyStrong, { flexShrink: 1 }]} numberOfLines={2}>{p.name}</Text>
              </Row>
            ),
          },
          { key: 'cat', title: 'Category', flex: 1.1, wideOnly: true, render: (p) => categories.find((c) => c.id === p.categoryId)?.name ?? p.categoryId },
          { key: 'price', title: 'Price', flex: 0.8, render: (p) => `${rupees(p.price)}${p.mrp > p.price ? ` / ${rupees(p.mrp)}` : ''}` },
          {
            key: 'stock',
            title: 'Stock',
            flex: 0.9,
            render: (p) => (
              <Badge label={(p.stock ?? 0) === 0 ? 'OUT' : `${p.stock}`} tone={(p.stock ?? 0) === 0 ? 'danger' : (p.stock ?? 0) <= LOW_STOCK ? 'warning' : 'success'} />
            ),
          },
          {
            key: 'quick',
            title: 'Restock',
            flex: 0.9,
            wideOnly: true,
            render: (p) => (
              <Row gap={4}>
                <Button title="+10" size="sm" variant="secondary" onPress={() => adjustStock(p.id, 10)} accessibilityLabel={`Add 10 units of ${p.name}`} />
                <Button title="+50" size="sm" variant="secondary" onPress={() => adjustStock(p.id, 50)} accessibilityLabel={`Add 50 units of ${p.name}`} />
              </Row>
            ),
          },
          { key: 'listed', title: 'Store', flex: 0.7, render: (p) => <Badge label={p.listed === false ? 'HIDDEN' : 'LISTED'} tone={p.listed === false ? 'neutral' : 'success'} /> },
        ]}
      />
    </Screen>
  );
}
