import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Platform, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppStoreProvider, useApp } from '@/store/AppStore';
import { colors, fontFiles } from '@/theme';

function RootNavigator() {
  const { hydrated } = useApp();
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
      {/* (tabs) redirects to /welcome until the user logs in or picks guest browsing; welcome redirects back once they have. */}
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
      {/* Auth screens stay reachable so guests can log in when an action needs an account */}
      <Stack.Screen name="login" />
      <Stack.Screen name="otp" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}

/** On a wide web screen, show the app inside a phone-width column so the demo looks like the mobile app. */
function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < 600) return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: '#DFE4E0', alignItems: 'center', justifyContent: 'center', paddingVertical: 24 }}>
      <View
        style={{
          flex: 1,
          width: 420,
          maxHeight: 900,
          borderRadius: 36,
          overflow: 'hidden',
          borderWidth: 10,
          borderColor: '#1A1C1E',
          backgroundColor: colors.background,
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
        }}
      >
        {children}
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar style="dark" />
        <PhoneFrame>
          <RootNavigator />
        </PhoneFrame>
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
