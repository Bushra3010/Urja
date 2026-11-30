import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { CartButton, ProductCard } from '@/components/domain';
import { Chip, EmptyState, Input, Row, Screen } from '@/components/ui';
import { categories, products } from '@/data/catalog';
import { useT } from '@/i18n';
import { colors, font, spacing } from '@/theme';
import type { ProductCategoryId } from '@/types';

type Sort = 'popular' | 'price_asc' | 'price_desc' | 'rating';

export default function Shop() {
  const t = useT();
  const params = useLocalSearchParams<{ category?: ProductCategoryId; q?: string }>();
  const [category, setCategory] = useState<ProductCategoryId | undefined>(params.category);
  const [query, setQuery] = useState(params.q ?? '');
  const [sort, setSort] = useState<Sort>('popular');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number | undefined>();

  const [lastCategoryParam, setLastCategoryParam] = useState(params.category);
  if (params.category !== lastCategoryParam) {
    setLastCategoryParam(params.category);
    if (params.category) setCategory(params.category);
  }

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = products.filter(
      (p) =>
        (!category || p.categoryId === category) &&
        (!q || `${p.name} ${p.shortDescription} ${p.tags.join(' ')}`.toLowerCase().includes(q)) &&
        (!inStockOnly || p.inStock) &&
        (!maxPrice || p.price <= maxPrice),
    );
    const sorters: Record<Sort, (a: (typeof products)[number], b: (typeof products)[number]) => number> = {
      popular: (a, b) => b.reviewCount - a.reviewCount,
      price_asc: (a, b) => a.price - b.price,
      price_desc: (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
    };
    return filtered.sort(sorters[sort]);
  }, [category, query, sort, inStockOnly, maxPrice]);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={font.h1}>{t('shop')}</Text>
        <CartButton />
      </Row>
      <Input icon="magnify" placeholder="Search Ayurvedic products" value={query} onChangeText={setQuery} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label="All" selected={!category} onPress={() => setCategory(undefined)} />
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} icon={c.icon} selected={category === c.id} onPress={() => setCategory(category === c.id ? undefined : c.id)} />
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label="Popular" icon="fire" selected={sort === 'popular'} onPress={() => setSort('popular')} />
        <Chip label="Top rated" icon="star-outline" selected={sort === 'rating'} onPress={() => setSort('rating')} />
        <Chip label="Price ↑" selected={sort === 'price_asc'} onPress={() => setSort('price_asc')} />
        <Chip label="Price ↓" selected={sort === 'price_desc'} onPress={() => setSort('price_desc')} />
        <Chip label="Under ₹500" selected={maxPrice === 500} onPress={() => setMaxPrice(maxPrice === 500 ? undefined : 500)} />
        <Chip label="In stock" selected={inStockOnly} onPress={() => setInStockOnly(!inStockOnly)} />
      </ScrollView>

      <Text style={[font.small, { color: colors.textMuted }]}>{list.length} products</Text>
      {list.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md }}>
          {list.map((p) => (
            <ProductCard key={p.id} product={p} width="48.5%" />
          ))}
        </View>
      ) : (
        <EmptyState icon="leaf-off" title="No products found" body="Try a different search or filter." />
      )}
    </Screen>
  );
}
