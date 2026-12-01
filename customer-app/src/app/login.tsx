import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { finishAuth } from '@/components/domain';
import { brandImages } from '@/data/images';
import { Button, Chip, Divider, Header, Icon, Input, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { isValidPhone, loginWithEmail, loginWithGoogle, requestOtp } from '@/services/auth';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, spacing } from '@/theme';

export default function Login() {
  const t = useT();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { signIn, session, continueAsGuest } = useApp();
  const [method, setMethod] = useState<'phone' | 'email'>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState<'otp' | 'email' | 'google' | null>(null);

  const run = async (kind: NonNullable<typeof loading>, fn: () => Promise<void>) => {
    setError(undefined);
    setLoading(kind);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  };

  const sendOtp = () =>
    run('otp', async () => {
      await requestOtp(phone);
      router.push({ pathname: '/otp', params: { phone, next } });
    });

  const emailLogin = () =>
    run('email', async () => {
      signIn(await loginWithEmail(email, password));
      finishAuth(next);
    });

  const google = () =>
    run('google', async () => {
      signIn(await loginWithGoogle());
      finishAuth(next);
    });

  return (
    <Screen>
      <Header title={t('login')} back={router.canGoBack()} />
      <View style={{ alignItems: 'center', gap: 4, marginBottom: spacing.sm }}>
        <Image source={brandImages.logo} style={{ width: 200, height: 122 }} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
        <Text style={[font.body, { color: colors.textMuted }]}>Welcome back! Log in to continue</Text>
      </View>

      <Row gap={spacing.sm}>
        <Chip label={t('loginWithMobile')} icon="cellphone" selected={method === 'phone'} onPress={() => setMethod('phone')} />
        <Chip label={t('loginWithEmail')} icon="email-outline" selected={method === 'email'} onPress={() => setMethod('email')} />
      </Row>

      {method === 'phone' ? (
        <View style={{ gap: spacing.md }}>
          <Input
            label={t('mobileNumber')}
            icon="phone-outline"
            placeholder="98765 43210"
            keyboardType="phone-pad"
            maxLength={10}
            value={phone}
            onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
            error={error}
            autoComplete="tel"
          />
          <Button title={t('sendOtp')} onPress={sendOtp} loading={loading === 'otp'} disabled={!isValidPhone(phone)} />
          <Text style={[font.small, { color: colors.textMuted, textAlign: 'center' }]}>We’ll send a 6-digit verification code by SMS.</Text>
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <Input label={t('email')} icon="email-outline" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} autoComplete="email" />
          <Input label={t('password')} icon="lock-outline" placeholder="••••••••" secureTextEntry value={password} onChangeText={setPassword} error={error} autoComplete="password" />
          <Pressable onPress={() => router.push('/forgot-password')} style={{ alignSelf: 'flex-end' }}>
            <Text style={[font.smallStrong, { color: colors.primary }]}>{t('forgotPassword')}</Text>
          </Pressable>
          <Button title={t('login')} onPress={emailLogin} loading={loading === 'email'} disabled={!email || !password} />
        </View>
      )}

      <Row style={{ marginVertical: spacing.sm }}>
        <Divider style={{ flex: 1 }} />
        <Text style={[font.small, { color: colors.textFaint }]}>or</Text>
        <Divider style={{ flex: 1 }} />
      </Row>

      <Pressable onPress={google} style={styles.google} disabled={!!loading}>
        <Icon name="google" size={20} color="#DB4437" />
        <Text style={font.bodyStrong}>{loading === 'google' ? 'Connecting…' : t('continueWithGoogle')}</Text>
      </Pressable>

      <Row style={{ justifyContent: 'center' }} gap={4}>
        <Text style={[font.body, { color: colors.textMuted }]}>{t('newUser')}</Text>
        <Pressable onPress={() => router.push({ pathname: '/register', params: { next } })}>
          <Text style={[font.bodyStrong, { color: colors.primary }]}>{t('createAccount')}</Text>
        </Pressable>
      </Row>

      {!session ? (
        <Button title={t('browseAsGuest')} variant="ghost" onPress={() => { continueAsGuest(); finishAuth(); }} />
      ) : null}

      <Text style={[font.small, { color: colors.textFaint, textAlign: 'center' }]}>
        Demo build: any valid number works; OTP is 123456.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  google: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 50, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
});
