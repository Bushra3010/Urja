import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DoctorStoreProvider, useDoctor } from '@/store/DoctorStore';
import { colors } from '@/theme';

const PRIVATE_SCREENS = [
  '(tabs)',
  'appointment/[id]',
  'reschedule/[id]',
  'follow-up',
  'consult/[id]',
  'prescription/new',
  'prescription/[id]',
  'patient/[id]',
  'schedule/[key]',
  'leave',
  'earnings',
  'reviews',
  'notifications',
  'profile',
  'templates',
  'language',
  'privacy',
  'support',
];

function RootNavigator() {
  const { hydrated, signedIn } = useDoctor();
  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      {/* Everything except login needs a signed-in doctor; signed-out visits fall back to login. */}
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
      <DoctorStoreProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </DoctorStoreProvider>
    </SafeAreaProvider>
  );
}
