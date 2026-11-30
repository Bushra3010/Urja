import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { DoctorCard, ProductCard } from '@/components/domain';
import { Card, EmptyState, Header, Icon, Input, Row, Screen, SectionHeader } from '@/components/ui';
import { articles, doctors, products } from '@/data/catalog';
import { useT } from '@/i18n';
import { colors, font, spacing } from '@/theme';

const suggestions = ['Ashwagandha', 'Sexual wellness', 'Panchakarma', 'PCOS', 'Hair fall', 'Immunity'];

export default function Search() {
  const t = useT();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();

  const results = useMemo(() => {
    if (term.length < 2) return null;
    const has = (s: string) => s.toLowerCase().includes(term);
    return {
      doctors: doctors.filter((d) => has(`${d.name} ${d.specialization} ${d.about}`)),
      products: products.filter((p) => has(`${p.name} ${p.shortDescription} ${p.tags.join(' ')} ${p.description}`)),
      articles: articles.filter((a) => has(`${a.title} ${a.summary}`)),
    };
  }, [term]);

  const empty = results && !results.doctors.length && !results.products.length && !results.articles.length;

  return (
    <Screen>
      <Header title="Search" />
      <Input icon="magnify" placeholder={t('search')} value={q} onChangeText={setQ} autoFocus returnKeyType="search" />

      {!results ? (
        <>
          <SectionHeader title="Popular searches" />
          <Row style={{ flexWrap: 'wrap' }}>
            {suggestions.map((s) => (
              <Card key={s} onPress={() => setQ(s)} style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md }} padded={false}>
                <Row gap={4}>
                  <Icon name="trending-up" size={16} color={colors.textMuted} />
                  <Text style={font.smallStrong}>{s}</Text>
                </Row>
              </Card>
            ))}
          </Row>
        </>
      ) : empty ? (
        <EmptyState icon="magnify-close" title={`No results for “${q}”`} body="Try a doctor’s name, a condition or a product." />
      ) : (
        <>
          {results.doctors.length ? <SectionHeader title={`Doctors (${results.doctors.length})`} /> : null}
          {results.doctors.map((d) => <DoctorCard key={d.id} doctor={d} />)}
          {results.products.length ? <SectionHeader title={`Products (${results.products.length})`} /> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md }}>
            {results.products.map((p) => <ProductCard key={p.id} product={p} width="48.5%" />)}
          </View>
          {results.articles.length ? <SectionHeader title="Articles" /> : null}
          {results.articles.map((a) => (
            <Card key={a.id} onPress={() => router.push(`/article/${a.id}`)}>
              <Text style={font.bodyStrong}>{a.title}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{a.summary}</Text>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
