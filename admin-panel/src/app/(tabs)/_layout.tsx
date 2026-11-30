import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useWide } from '@/components/common';
import { Icon } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors } from '@/theme';

/** Sections. On phones only the first four + "More" sit in the bottom bar; the rest open from More. */
const SECTIONS: { name: string; title: string; icon: string; iconActive: string; phone?: boolean }[] = [
  { name: 'index', title: 'Dashboard', icon: 'view-dashboard-outline', iconActive: 'view-dashboard', phone: true },
  { name: 'appointments', title: 'Appointments', icon: 'calendar-blank-outline', iconActive: 'calendar-check', phone: true },
  { name: 'orders', title: 'Orders', icon: 'package-variant', iconActive: 'package-variant-closed', phone: true },
  { name: 'doctors', title: 'Doctors', icon: 'doctor', iconActive: 'doctor' },
  { name: 'customers', title: 'Customers', icon: 'account-group-outline', iconActive: 'account-group' },
  { name: 'products', title: 'Products', icon: 'leaf', iconActive: 'leaf' },
  { name: 'payments', title: 'Payments', icon: 'credit-card-outline', iconActive: 'credit-card' },
  { name: 'support', title: 'Support', icon: 'lifebuoy', iconActive: 'lifebuoy', phone: true },
  { name: 'reviews', title: 'Reviews', icon: 'star-outline', iconActive: 'star' },
  { name: 'marketing', title: 'Marketing', icon: 'bullhorn-outline', iconActive: 'bullhorn' },
  { name: 'content', title: 'Content', icon: 'book-open-page-variant-outline', iconActive: 'book-open-page-variant' },
  { name: 'clinics', title: 'Clinics', icon: 'hospital-building', iconActive: 'hospital-building' },
  { name: 'more', title: 'More', icon: 'dots-horizontal-circle-outline', iconActive: 'dots-horizontal-circle', phone: true },
];

export default function TabLayout() {
  const wide = useWide();
  const { signedIn } = useAdmin();
  if (!signedIn) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarActiveBackgroundColor: wide ? colors.primaryLight : undefined,
        tabBarStyle: wide
          ? { backgroundColor: colors.surface, borderRightColor: colors.border, width: 220, paddingTop: 12 }
          : { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: wide ? { fontSize: 14, fontWeight: '600' } : { fontSize: 10, fontWeight: '600', marginBottom: 4 },
        tabBarItemStyle: wide ? { borderRadius: 10, marginHorizontal: 10, marginVertical: 0, minHeight: 42, maxHeight: 44, justifyContent: 'flex-start' } : { paddingHorizontal: 0 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {SECTIONS.map((s) => (
        <Tabs.Screen
          key={s.name}
          name={s.name}
          options={{
            // Phone tab labels must fit ~75px.
            title: s.name === 'more' && wide ? 'Account' : s.name === 'appointments' && !wide ? 'Bookings' : s.title,
            // On phones, secondary sections leave the bottom bar but stay routable (opened from More).
            // `href: null` would also make them unreachable by router.push, so hide the button instead.
            ...(wide || s.phone ? {} : { tabBarItemStyle: { display: 'none' as const } }),
            tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
              <Icon name={focused ? s.iconActive : s.icon} size={wide ? 21 : 24} color={String(color ?? colors.textFaint)} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
