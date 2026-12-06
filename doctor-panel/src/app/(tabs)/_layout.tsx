import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useWide } from '@/components/common';
import { PlusTabBar, type BarItem, type QuickAction } from '@/components/PlusTabBar';
import { Icon } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor } from '@/store/DoctorStore';
import { colors, ff } from '@/theme';

/** Phone bar: four tabs around the "+". Availability moves to More on phones. */
const BAR: BarItem[] = [
  { name: 'index', icon: 'view-dashboard-outline', iconActive: 'view-dashboard', label: 'Dashboard' },
  { name: 'appointments', icon: 'calendar-blank-outline', iconActive: 'calendar-check', label: 'Schedule' },
  { name: 'patients', icon: 'account-group-outline', iconActive: 'account-group', label: 'Patients' },
  { name: 'more', icon: 'dots-horizontal-circle-outline', iconActive: 'dots-horizontal-circle', label: 'More' },
];

const ACTIONS: QuickAction[] = [
  { icon: 'calendar-remove-outline', title: 'Mark leave', subtitle: 'Block dates so no new bookings come in', href: '/leave', tint: '#FDECEC', color: '#E5484D' },
  { icon: 'clock-edit-outline', title: 'Change timings', subtitle: 'Clinic hours and online consult hours', href: '/availability', tint: '#E8F0FE', color: '#3B82F6' },
  { icon: 'file-document-edit-outline', title: 'Prescription templates', subtitle: 'Reusable medicines and advice', href: '/templates', tint: '#E4F3E8', color: '#2BA84A' },
  { icon: 'star-outline', title: 'Reply to reviews', subtitle: 'Patient feedback', href: '/reviews', tint: '#FFF5D6', color: '#F5A700' },
];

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
      tabBar={wide ? undefined : (props) => <PlusTabBar {...props} items={BAR} actions={ACTIONS} sheetTitle="Quick actions" />}
      screenOptions={{
        headerShown: false,
        // Sidebar on tablets/desktop, bottom bar on phones.
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#9AA0A5',
        tabBarActiveBackgroundColor: wide ? colors.primaryLight : undefined,
        tabBarStyle: wide
          ? { backgroundColor: colors.surface, borderRightColor: colors.border, width: 230, paddingTop: 16 }
          : { backgroundColor: colors.surface, borderTopColor: '#EEEFED', height: 68, paddingTop: 8, boxShadow: '0 -4px 16px rgba(20, 22, 24, 0.05)' },
        tabBarLabelStyle: wide ? { fontSize: 14, fontWeight: '600', fontFamily: ff('600') } : { fontSize: 11, fontWeight: '600', fontFamily: ff('600'), marginBottom: 6 },
        tabBarItemStyle: wide ? { borderRadius: 999, marginHorizontal: 10, marginVertical: 2, justifyContent: 'flex-start' } : { paddingHorizontal: 0 },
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
