import { Redirect, Tabs } from 'expo-router';

import { TabBar } from '@/components/TabBar';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors } from '@/theme';

export default function TabLayout() {
  const t = useT();
  const { session } = useApp();
  if (!session) return <Redirect href="/welcome" />;

  return (
    <Tabs
      // Icon-only bar with a raised "+" (new booking) in the middle, per the style reference.
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabHome') }} />
      <Tabs.Screen name="doctors" options={{ title: 'Consult' }} />
      <Tabs.Screen name="shop" options={{ title: 'Products' }} />
      {/* Not in the bar; opened from Profile → My Orders and after checkout. */}
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="profile" options={{ title: t('tabProfile') }} />
    </Tabs>
  );
}
