import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AdminStoreProvider, useAdmin } from '@/store/AdminStore';
import { colors, fontFiles } from '@/theme';

const PRIVATE_SCREENS = [
  '(tabs)',
  'appointment/[id]',
  'order/[id]',
  'doctor/[id]',
  'customer/[id]',
  'product/[id]',
  'coupon/[code]',
  'content/[id]',
  'clinic/[id]',
  'ticket/[id]',
  'broadcast',
  'activity',
];

function RootNavigator() {
  const { hydrated, signedIn } = useAdmin();
  // Urbanist is the brand font; if it fails to load we still render with the system font.
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  if (!hydrated || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      {/* Everything except login needs a signed-in admin; signed-out visits fall back to login. */}
      <Stack.Protected guard={signedIn}>
        {PRIVATE_SCREENS.map((name) => (
          <Stack.Screen key={name} name={name} />
        ))}
      </Stack.Protected>
      <Stack.Screen name="login" options={{ animation: 'fade' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AdminStoreProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AdminStoreProvider>
    </SafeAreaProvider>
  );
}
