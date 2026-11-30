import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useWide } from '@/components/common';
import { Icon } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor } from '@/store/DoctorStore';
import { colors } from '@/theme';

export default function TabLayout() {
  const t = useT();
  const wide = useWide();
  const { signedIn } = useDoctor();
  if (!signedIn) return <Redirect href="/login" />;

  const tab = (icon: string, iconActive: string) => ({
    tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
      <Icon name={focused ? iconActive : icon} size={24} color={String(color ?? colors.textFaint)} />
    ),
  });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Sidebar on tablets/desktop, bottom bar on phones.
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarActiveBackgroundColor: wide ? colors.primaryLight : undefined,
        tabBarStyle: wide
          ? { backgroundColor: colors.surface, borderRightColor: colors.border, width: 230, paddingTop: 16 }
          : { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: wide ? { fontSize: 14, fontWeight: '600' } : { fontSize: 10, fontWeight: '600', letterSpacing: -0.2, marginBottom: 4 },
        tabBarItemStyle: wide ? { borderRadius: 12, marginHorizontal: 10, marginVertical: 2, justifyContent: 'flex-start' } : { paddingHorizontal: 0 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabDashboard'), ...tab('view-dashboard-outline', 'view-dashboard') }} />
      <Tabs.Screen name="appointments" options={{ title: t('tabAppointments'), ...tab('calendar-blank-outline', 'calendar-check') }} />
      <Tabs.Screen name="patients" options={{ title: t('tabPatients'), ...tab('account-group-outline', 'account-group') }} />
      <Tabs.Screen name="availability" options={{ title: t('tabAvailability'), ...tab('clock-outline', 'clock') }} />
      <Tabs.Screen name="more" options={{ title: t('tabMore'), ...tab('dots-horizontal-circle-outline', 'dots-horizontal-circle') }} />
    </Tabs>
  );
}
