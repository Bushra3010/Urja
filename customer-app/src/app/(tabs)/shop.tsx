import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CartButton } from '@/components/domain';
import { StoreProductCard } from '@/components/store';
import { Chip, EmptyState, Icon, Screen } from '@/components/ui';
import { categories, coupons, products } from '@/data/catalog';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, radius, spacing } from '@/theme';
import type { ProductCategoryId } from '@/types';
import { rupees } from '@/utils/format';

type Sort = 'popular' | 'price_asc' | 'price_desc' | 'rating';

const sorters: Record<Sort, (a: (typeof products)[number], b: (typeof products)[number]) => number> = {
  popular: (a, b) => b.reviewCount - a.reviewCount,
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
};

/** Offer banner colours: the logo green and orange, plus a calm blue. */
const BANNER_COLORS = [colors.primary, colors.accent, '#175CD3'];

export default function Shop() {
  const params = useLocalSearchParams<{ category?: ProductCategoryId; q?: string }>();
  const { addresses } = useApp();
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

  const q = query.trim().toLowerCase();
  const list = useMemo(
    () =>
      products
        .filter(
          (p) =>
            p.listed !== false &&
            (!category || p.categoryId === category) &&
            (!q || `${p.name} ${p.shortDescription} ${p.tags.join(' ')}`.toLowerCase().includes(q)) &&
            (!inStockOnly || p.inStock) &&
            (!maxPrice || p.price <= maxPrice),
        )
        .sort(sorters[sort]),
    [category, q, sort, inStockOnly, maxPrice],
  );

  // Browse view (no search/filters): one shelf per category, like a store front.
  const browsing = !category && !q && !inStockOnly && !maxPrice && sort === 'popular';
  const shelves = categories.map((c) => ({ cat: c, items: list.filter((p) => p.categoryId === c.id) })).filter((s) => s.items.length);
  const address = addresses[0];
  const activeCoupons = coupons.filter((c) => c.active !== false);

  const banners = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg }}>
      {activeCoupons.map((c, i) => (
        <Pressable key={c.code} onPress={() => router.push('/offers')} style={[styles.banner, { backgroundColor: BANNER_COLORS[i % BANNER_COLORS.length] }]} accessibilityRole="button">
          <Text style={[font.small, { color: 'rgba(255,255,255,0.9)' }]}>URJA Wellness Store</Text>
          <Text style={styles.bannerTitle}>{c.type === 'percent' ? `${c.value}% OFF` : `${rupees(c.value)} OFF`}</Text>
          <Text style={[font.small, { color: '#fff' }]} numberOfLines={2}>{c.description}</Text>
          <View style={styles.code}>
            <Text style={[font.tiny, { color: colors.text, letterSpacing: 1 }]}>CODE: {c.code}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );

  return (
    <Screen contentStyle={{ gap: spacing.md }}>
      {/* Search + cart */}
      <View style={styles.top}>
        <View style={styles.search}>
          <Icon name="magnify" size={22} color={colors.textMuted} />
          <TextInput
            placeholder="Search for products"
            placeholderTextColor={colors.textFaint}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            accessibilityLabel="Search for products"
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search" hitSlop={8}>
              <Icon name="close-circle" size={18} color={colors.textFaint} />
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => router.push('/support')} accessibilityLabel="Help & support" style={styles.iconBtn} hitSlop={6}>
          <Icon name="headset" size={24} />
        </Pressable>
        <CartButton />
      </View>

      {/* Delivery address */}
      <Pressable onPress={() => router.push('/addresses')} style={styles.address} accessibilityRole="button">
        <Icon name="map-marker" size={20} color={colors.primary} />
        <Text style={[font.bodyStrong, { flex: 1 }]} numberOfLines={1}>
          {address ? `Deliver to ${address.name.split(' ')[0]}, ${address.city} ${address.pincode}` : 'Add delivery address'}
        </Text>
        <Icon name="chevron-right" size={20} color={colors.primary} />
      </Pressable>

      {/* Categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Pressable onPress={() => setCategory(undefined)} style={[styles.cat, !category && styles.catActive]} accessibilityRole="tab" accessibilityState={{ selected: !category }}>
          <Text style={[styles.catText, !category && { color: '#fff' }]}>All</Text>
        </Pressable>
        {categories.map((c) => {
          const on = category === c.id;
          return (
            <Pressable key={c.id} onPress={() => setCategory(on ? undefined : c.id)} style={[styles.cat, on && styles.catActive]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[styles.catText, on && { color: '#fff' }]}>{c.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Sort & filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label="Popular" selected={sort === 'popular'} onPress={() => setSort('popular')} />
        <Chip label="Top rated" selected={sort === 'rating'} onPress={() => setSort('rating')} />
        <Chip label="Price: Low to High" selected={sort === 'price_asc'} onPress={() => setSort('price_asc')} />
        <Chip label="Price: High to Low" selected={sort === 'price_desc'} onPress={() => setSort('price_desc')} />
        <Chip label="Under ₹500" selected={maxPrice === 500} onPress={() => setMaxPrice(maxPrice === 500 ? undefined : 500)} />
        <Chip label="In stock" selected={inStockOnly} onPress={() => setInStockOnly(!inStockOnly)} />
      </ScrollView>

      {browsing ? (
        <>
          {shelves.map((s, i) => (
            <View key={s.cat.id} style={styles.shelf}>
              <View style={styles.shelfHead}>
                <Text style={font.h3}>{s.cat.name}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{s.items.length} products</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg }}>
                {s.items.map((p) => (
                  <StoreProductCard key={p.id} product={p} width={212} />
                ))}
              </ScrollView>
              <Pressable onPress={() => setCategory(s.cat.id)} style={styles.viewAll} accessibilityRole="button" accessibilityLabel={`View all ${s.cat.name}`}>
                <Text style={[font.bodyStrong, { color: colors.primary }]}>View All</Text>
                <Icon name="chevron-right" size={20} color={colors.primary} />
              </Pressable>
              {i === 0 && activeCoupons.length ? <View style={{ marginTop: spacing.lg }}>{banners}</View> : null}
            </View>
          ))}
        </>
      ) : (
        <>
          <Text style={[font.small, { color: colors.textMuted }]}>
            {list.length} {list.length === 1 ? 'product' : 'products'}
            {category ? ` in ${categories.find((c) => c.id === category)?.name}` : ''}
          </Text>
          {list.length ? (
            <View style={styles.grid}>
              {list.map((p) => (
                <StoreProductCard key={p.id} product={p} width="48.5%" />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="magnify"
              title="No products found"
              body="Try a different search or clear the filters."
              action="Clear filters"
              onAction={() => {
                setQuery('');
                setCategory(undefined);
                setMaxPrice(undefined);
                setInStockOnly(false);
                setSort('popular');
              }}
            />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 46 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: ff('500'), color: colors.text, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 42, alignItems: 'center', justifyContent: 'center' },
  address: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.primaryLight, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12 },
  cat: { paddingHorizontal: spacing.lg, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  catActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catText: { ...font.bodyStrong, color: colors.text },
  shelf: { gap: spacing.md, marginTop: spacing.sm },
  shelfHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  viewAll: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, height: 44, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.surface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  banner: { width: 260, borderRadius: radius.lg, padding: spacing.lg, gap: 4 },
  bannerTitle: { color: '#fff', fontSize: 28, fontWeight: '800', fontFamily: ff('800') },
  code: { alignSelf: 'flex-start', backgroundColor: '#fff', paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 4, marginTop: spacing.sm },
});
