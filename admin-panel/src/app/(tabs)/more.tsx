import { router } from 'expo-router';
import { Text } from 'react-native';

import { confirmAction, PageHeader, useWide } from '@/components/common';
import { Card, ListItem, Notice, Screen, SectionHeader } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font } from '@/theme';

/** Sections that live only in the sidebar on desktop; on phones they're listed here. */
const PHONE_SECTIONS = [
  { href: '/support', title: 'Support', icon: 'lifebuoy', sub: 'Tickets from customers and doctors' },
  { href: '/doctors', title: 'Doctors', icon: 'doctor', sub: 'Onboarding, approvals' },
  { href: '/customers', title: 'Customers', icon: 'account-group-outline', sub: 'Accounts, blocks' },
  { href: '/products', title: 'Products', icon: 'leaf', sub: 'Catalogue and stock' },
  { href: '/payments', title: 'Payments', icon: 'credit-card-outline', sub: 'Refunds and doctor payouts' },
  { href: '/reviews', title: 'Reviews', icon: 'star-outline', sub: 'Moderation' },
  { href: '/marketing', title: 'Marketing', icon: 'bullhorn-outline', sub: 'Coupons, banners, notifications' },
  { href: '/content', title: 'Content', icon: 'book-open-page-variant-outline', sub: 'Articles and health tips' },
  { href: '/clinics', title: 'Clinics', icon: 'hospital-building', sub: 'Cities and locations' },
] as const;

export default function More() {
  const wide = useWide();
  const { user, signOut, resetDemo, activity } = useAdmin();

  return (
    <Screen>
      <PageHeader title={wide ? 'Account' : 'More'} subtitle={`${user?.name} · ${user?.email}`} />
      {!wide ? (
        <Card padded={false}>
          {PHONE_SECTIONS.map((s) => (
            <ListItem key={s.href} icon={s.icon} title={s.title} subtitle={s.sub} onPress={() => router.push(s.href)} />
          ))}
        </Card>
      ) : null}

      <SectionHeader title="Account" />
      <Card padded={false}>
        <ListItem icon="history" title="Activity log" subtitle={`${activity.length} actions recorded`} onPress={() => router.push('/activity')} />
        <ListItem icon="shield-lock-outline" title="Password & 2-step verification" subtitle="Managed by Super Admin" />
        <ListItem icon="logout" title="Sign out" danger onPress={() => confirmAction('Sign out?', 'You will need your password and a code to sign back in.', 'Sign out', signOut)} />
      </Card>

      <Notice icon="account-key-outline" text="Admin roles, the platform fee and other platform-wide settings are managed in the Super Admin panel (Phase 5)." />

      {__DEV__ || process.env.EXPO_PUBLIC_DEMO === "1" ? (
        <>
          <SectionHeader title="Prototype" />
          <Card padded={false}>
            <ListItem icon="restore" title="Reset demo data" subtitle="Regenerate bookings and orders around today's date" onPress={() => confirmAction('Reset demo data?', 'All changes made in this prototype are discarded.', 'Reset', resetDemo, true)} />
          </Card>
          <Text style={[font.tiny, { color: colors.textFaint }]}>Data is stored on this device only until the backend is connected.</Text>
        </>
      ) : null}
    </Screen>
  );
}
