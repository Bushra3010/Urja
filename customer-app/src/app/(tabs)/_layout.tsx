import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { Icon } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors } from '@/theme';

export default function TabLayout() {
  const t = useT();
  const { session } = useApp();
  if (!session) return <Redirect href="/welcome" />;

  const tab = (icon: string, iconActive: string) => ({
    tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
      <Icon name={focused ? iconActive : icon} size={24} color={String(color ?? colors.textFaint)} />
    ),
  });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', letterSpacing: -0.2, marginBottom: 4 },
        tabBarItemStyle: { paddingHorizontal: 0 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabHome'), ...tab('home-outline', 'home') }} />
      <Tabs.Screen name="doctors" options={{ title: t('tabDoctors'), ...tab('doctor', 'doctor') }} />
      <Tabs.Screen name="appointments" options={{ title: t('tabAppointment'), ...tab('calendar-blank-outline', 'calendar-check') }} />
      <Tabs.Screen name="shop" options={{ title: t('tabShop'), ...tab('shopping-outline', 'shopping') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabProfile'), ...tab('account-circle-outline', 'account-circle') }} />
    </Tabs>
  );
}
