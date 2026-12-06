import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useWide } from '@/components/common';
import { brandImages } from '@/data/images';
import { Button, Icon, Input, Notice, Row } from '@/components/ui';
import { checkPassword, DEMO_EMAIL, DEMO_OTP, DEMO_PASSWORD, isValidEmail, verifyCode } from '@/services/auth';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, radius, spacing } from '@/theme';

export default function Login() {
  const wide = useWide();
  const { signedIn, signIn } = useAdmin();
  const [step, setStep] = useState<'password' | 'code'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [phoneMasked, setPhoneMasked] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (signedIn) return <Redirect href="/" />;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const onPassword = () =>
    run(async () => {
      if (!isValidEmail(email)) return setError('Enter a valid email address.');
      const r = await checkPassword(email, password);
      if (!r.ok) return setError(r.error);
      setPhoneMasked(r.phoneMasked);
      setStep('code');
    });

  const onCode = () =>
    run(async () => {
      const r = await verifyCode(email, code);
      if (!r.ok) return setError(r.error);
      signIn(r.user);
      router.replace('/');
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.wrap, wide && styles.wrapWide]} keyboardShouldPersistTaps="handled">
          <LinearGradient colors={['#FFFFFF', '#FFFFFF']} style={[styles.brand, wide && styles.brandWide]}>
            <Image source={brandImages.logo} style={wide ? styles.logoWide : styles.logo} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
            <View style={styles.pill}>
              <Icon name="shield-account" size={16} color="#fff" />
              <Text style={[font.smallStrong, { color: '#fff' }]}>Admin Panel</Text>
            </View>
            <Text style={[font.body, { color: colors.textMuted, textAlign: wide ? 'left' : 'center' }]}>Run day-to-day operations: bookings, orders, doctors, payments and support.</Text>
            {wide ? (
              <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
                {['Appointments across every doctor and clinic', 'Order fulfilment, returns and refunds', 'Doctor onboarding, approvals and payouts', 'Store catalogue, coupons and content'].map((x) => (
                  <Row key={x}>
                    <Icon name="check-circle" size={18} color={colors.primary} />
                    <Text style={[font.body, { color: colors.text }]}>{x}</Text>
                  </Row>
                ))}
              </View>
            ) : null}
          </LinearGradient>

          <View style={[styles.form, wide && { flex: 1, maxWidth: 420 }]}>
            <View>
              <Text style={font.h1}>Sign in</Text>
              <Text style={[font.body, { color: colors.textMuted }]}>{step === 'password' ? 'Use your URJA staff account.' : `Enter the 6-digit code sent to ${phoneMasked}.`}</Text>
            </View>
            {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}

            {step === 'password' ? (
              <>
                <Input label="Work email" icon="email-outline" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} placeholder="name@urja.health" />
                <Input label="Password" icon="lock-outline" secureTextEntry value={password} onChangeText={setPassword} placeholder="Password" onSubmitEditing={onPassword} />
                <Button title="Continue" onPress={onPassword} loading={busy} />
              </>
            ) : (
              <>
                <Input label="Verification code" icon="shield-key-outline" keyboardType="number-pad" maxLength={6} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} placeholder="••••••" autoFocus onSubmitEditing={onCode} />
                <Button title="Verify and sign in" onPress={onCode} loading={busy} disabled={code.length !== 6} />
                <Button title="Use a different account" variant="ghost" size="sm" onPress={() => { setStep('password'); setCode(''); setError(''); }} />
              </>
            )}

            <Notice icon="shield-lock-outline" text="Admin accounts are created by URJA Super Admin. Forgot your password? Ask your Super Admin to reset it." />
            {__DEV__ || process.env.EXPO_PUBLIC_DEMO === "1" ? (
              <Text style={[font.small, { color: colors.textFaint }]}>
                [Demo] {DEMO_EMAIL} / {DEMO_PASSWORD}, then code {DEMO_OTP}.
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, gap: spacing.xl, flexGrow: 1 },
  wrapWide: { flexDirection: 'row', alignItems: 'stretch', padding: spacing.xxxl, gap: spacing.xxxl, maxWidth: 1080, width: '100%', alignSelf: 'center' },
  brand: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  logo: { width: 210, height: 128 },
  logoWide: { width: 300, height: 180 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  brandWide: { flex: 1, justifyContent: 'center', alignItems: 'flex-start', padding: spacing.xxxl },
  form: { gap: spacing.lg, justifyContent: 'center' },
});
