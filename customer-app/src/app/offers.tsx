import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Share, Text, View } from 'react-native';

import { ProductCard } from '@/components/domain';
import { Badge, Button, Card, Header, Icon, Row, Screen, SectionHeader } from '@/components/ui';
import { coupons, products } from '@/data/catalog';
import { useApp } from '@/store/AppStore';
import { colors, font, gradients, radius, spacing } from '@/theme';

const plans = [
  { id: 'm1', name: 'URJA Care', price: '₹499 / yr', perks: ['10% off all products', '1 free online consult', 'Priority booking'] },
  { id: 'm2', name: 'URJA Care+ Family', price: '₹999 / yr', perks: ['15% off all products', '4 free consults for family', 'Free delivery always', 'Dedicated care manager'] },
];

export default function Offers() {
  const { loyaltyPoints, user } = useApp();
  const referral = user ? `URJA${user.id.slice(-5)}` : 'URJA-FRIEND';
  const packages = products.filter((p) => p.isCombo || p.categoryId === 'packages');

  return (
    <Screen>
      <Header title="Offers & membership" />

      <LinearGradient colors={gradients.gold} style={{ borderRadius: radius.xl, padding: spacing.lg, gap: spacing.xs }}>
        <Row>
          <Icon name="star-circle" size={28} color="#fff" />
          <Text style={[font.h2, { color: '#fff' }]}>{loyaltyPoints} points</Text>
        </Row>
        <Text style={[font.small, { color: 'rgba(255,255,255,0.92)' }]}>Earn 1 point per ₹100 spent. 100 points = ₹50 off. Redeem at checkout.</Text>
      </LinearGradient>

      <SectionHeader title="Discount coupons & festival offers" />
      {coupons.map((c) => (
        <Card key={c.code}>
          <Row>
            <View style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 6 }}>
              <Text style={[font.smallStrong, { color: colors.accent, letterSpacing: 1 }]}>{c.code}</Text>
            </View>
            <Text style={[font.small, { flex: 1, color: colors.textMuted }]}>{c.description}</Text>
          </Row>
        </Card>
      ))}

      <SectionHeader title="Membership plans" />
      {plans.map((p, i) => (
        <Card key={p.id} style={{ gap: spacing.sm, borderColor: i === 1 ? colors.accent : colors.border }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={font.h3}>{p.name}</Text>
            {i === 1 ? <Badge label="BEST VALUE" tone="gold" /> : null}
          </Row>
          <Text style={[font.h2, { color: colors.primary }]}>{p.price}</Text>
          {p.perks.map((perk) => (
            <Row key={perk}>
              <Icon name="check" size={16} color={colors.success} />
              <Text style={font.small}>{perk}</Text>
            </Row>
          ))}
          <Button size="sm" variant={i === 1 ? 'gold' : 'outline'} title="Join (coming soon)" disabled />
        </Card>
      ))}

      <SectionHeader title="Refer & earn" />
      <Card style={{ gap: spacing.sm }}>
        <Text style={font.body}>Invite friends — they get ₹100 off, you get 100 points after their first order.</Text>
        <Row>
          <Text style={[font.h3, { letterSpacing: 2, flex: 1 }]}>{referral}</Text>
          <Button size="sm" icon="share-variant" title="Share" onPress={() => Share.share({ message: `Join me on URJA for Ayurvedic consultations & products. Use code ${referral} for ₹100 off.` })} />
        </Row>
      </Card>

      <SectionHeader title="Subscribe & save" />
      <Card style={{ gap: spacing.xs }}>
        <Row>
          <Icon name="autorenew" size={22} color={colors.primary} />
          <Text style={[font.bodyStrong, { flex: 1 }]}>Monthly auto-delivery</Text>
          <Badge label="SAVE 10%" tone="success" />
        </Row>
        <Text style={[font.small, { color: colors.textMuted }]}>Subscribe to your regular medicines and never run out. Pause or cancel anytime. (Available in the development phase.)</Text>
      </Card>

      <SectionHeader title="Special Ayurvedic packages" action="Shop" onAction={() => router.push({ pathname: '/shop', params: { category: 'packages' } })} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md }}>
        {packages.map((p) => <ProductCard key={p.id} product={p} width="48.5%" />)}
      </View>
    </Screen>
  );
}
