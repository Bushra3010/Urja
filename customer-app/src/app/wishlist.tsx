import { router } from 'expo-router';
import { View } from 'react-native';

import { ProductCard } from '@/components/domain';
import { EmptyState, Header, Screen } from '@/components/ui';
import { products } from '@/data/catalog';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { spacing } from '@/theme';

export default function Wishlist() {
  const t = useT();
  const { wishlist } = useApp();
  const items = products.filter((p) => wishlist.includes(p.id));
  return (
    <Screen>
      <Header title={t('wishlist')} subtitle={`${items.length} saved`} />
      {items.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md }}>
          {items.map((p) => <ProductCard key={p.id} product={p} width="48.5%" />)}
        </View>
      ) : (
        <EmptyState icon="heart-outline" title="Your wishlist is empty" body="Tap the heart on any product to save it here." action="Browse products" onAction={() => router.push('/shop')} />
      )}
    </Screen>
  );
}
