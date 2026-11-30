import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { confirmAction } from '@/components/domain';
import { Avatar, Badge, Button, Card, Divider, ListItem, Row, Screen } from '@/components/ui';
import { languages, useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, font, gradients, radius, spacing } from '@/theme';
import { initials } from '@/utils/format';

export default function Profile() {
  const t = useT();
  const { user, signOut, language, loyaltyPoints, appointments, orders, unreadCount } = useApp();

  return (
    <Screen>
      <Text style={font.h1}>{t('myAccount')}</Text>

      <LinearGradient colors={gradients.hero} style={{ borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md }}>
        <Row gap={spacing.md}>
          <Avatar label={user ? initials(user.name || user.email || 'U') || 'U' : 'G'} size={60} tint="rgba(255,255,255,0.15)" color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={[font.h3, { color: '#fff' }]}>{user ? user.name || 'URJA member' : t('guestUser')}</Text>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.8)' }]}>{user ? user.phone ? `+91 ${user.phone}` : user.email : 'Log in to book & order'}</Text>
          </View>
          {user ? <Button size="sm" variant="gold" title="Edit" onPress={() => router.push('/edit-profile')} /> : null}
        </Row>
        {user ? (
          <Row style={{ justifyContent: 'space-around' }}>
            <Stat value={String(appointments.length)} label="Appointments" />
            <Stat value={String(orders.length)} label="Orders" />
            <Stat value={String(loyaltyPoints)} label="Points" />
          </Row>
        ) : (
          <Button title={`${t('login')} / ${t('createAccount')}`} variant="gold" onPress={() => router.push('/login')} />
        )}
      </LinearGradient>

      {user ? (
        <Section>
          <ListItem icon="calendar-check" title={t('myAppointments')} onPress={() => router.push('/appointments')} />
          <Divider />
          <ListItem icon="package-variant" title={t('myOrders')} onPress={() => router.push('/orders')} />
          <Divider />
          <ListItem icon="heart-outline" title={t('wishlist')} onPress={() => router.push('/wishlist')} />
          <Divider />
          <ListItem icon="file-document-outline" title={t('myPrescriptions')} onPress={() => router.push({ pathname: '/records', params: { type: 'prescription' } })} />
          <Divider />
          <ListItem icon="folder-heart-outline" title={t('medicalRecords')} subtitle="Reports, history & consultation notes" onPress={() => router.push('/records')} />
          <Divider />
          <ListItem icon="receipt-text-outline" title={t('paymentHistory')} onPress={() => router.push('/payment-history')} />
        </Section>
      ) : null}

      {user ? (
        <Section>
          <ListItem icon="account-group-outline" title={t('familyMembers')} onPress={() => router.push('/family')} />
          <Divider />
          <ListItem icon="map-marker-outline" title={t('savedAddresses')} onPress={() => router.push('/addresses')} />
        </Section>
      ) : null}

      <Section>
        <ListItem icon="bell-outline" title={t('notifications')} onPress={() => router.push('/notifications')} right={unreadCount ? <Badge label={String(unreadCount)} tone="gold" /> : undefined} />
        <Divider />
        <ListItem icon="ticket-percent-outline" title={t('offersMembership')} subtitle="Coupons, membership, referral" onPress={() => router.push('/offers')} />
        <Divider />
        <ListItem icon="spa-outline" title={t('healthWellness')} onPress={() => router.push('/health')} />
        <Divider />
        <ListItem icon="heart-pulse" title={t('wellnessEducation')} onPress={() => router.push('/wellness')} />
        <Divider />
        <ListItem icon="translate" title={t('language')} subtitle={languages.find((l) => l.code === language)?.native} onPress={() => router.push('/language')} />
      </Section>

      <Section>
        <ListItem icon="lifebuoy" title={t('helpSupport')} subtitle="Call, WhatsApp, FAQs, complaints" onPress={() => router.push('/support')} />
        <Divider />
        <ListItem icon="shield-lock-outline" title={t('privacySecurity')} subtitle="Consent, policies, account deletion" onPress={() => router.push('/privacy')} />
      </Section>

      {user ? (
        <Button variant="danger" icon="logout" title={t('logout')} onPress={() => confirmAction(t('logout'), 'You can log back in anytime with OTP.', t('logout'), signOut)} />
      ) : null}
      <Text style={[font.tiny, { color: colors.textFaint, textAlign: 'center' }]}>URJA v1.0.0 · Phase 1 prototype</Text>
    </Screen>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return <Card padded={false} style={{ overflow: 'hidden' }}>{children}</Card>;
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={[font.h2, { color: '#fff' }]}>{value}</Text>
      <Text style={[font.small, { color: 'rgba(255,255,255,0.8)' }]}>{label}</Text>
    </View>
  );
}
