import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { finishAuth } from '@/components/domain';
import { Button, Chip, Header, Icon, Input, Notice, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { register } from '@/services/auth';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import type { User } from '@/types';

export default function Register() {
  const t = useT();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { signIn } = useApp();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', dob: '' });
  const [gender, setGender] = useState<User['gender']>();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const user = await register({ ...form, gender, dob: form.dob || undefined });
      signIn(user);
      finishAuth(next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header title={t('createAccount')} subtitle="Takes less than a minute" />
      <Input label={t('fullName')} icon="account-outline" value={form.name} onChangeText={set('name')} autoComplete="name" />
      <Input label={t('email')} icon="email-outline" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Input label={t('mobileNumber')} icon="phone-outline" value={form.phone} onChangeText={(v) => set('phone')(v.replace(/\D/g, ''))} keyboardType="phone-pad" maxLength={10} autoComplete="tel" />
      <Input label={t('password')} icon="lock-outline" value={form.password} onChangeText={set('password')} secureTextEntry placeholder="8+ characters, letters & numbers" autoComplete="new-password" />
      <View style={{ gap: spacing.xs }}>
        <Text style={[font.smallStrong, { color: colors.textMuted }]}>{t('gender')}</Text>
        <Row>
          {(['male', 'female', 'other'] as const).map((g) => (
            <Chip key={g} label={g[0].toUpperCase() + g.slice(1)} selected={gender === g} onPress={() => setGender(gender === g ? undefined : g)} />
          ))}
        </Row>
      </View>
      <Input label={t('dob')} icon="cake-variant-outline" value={form.dob} onChangeText={set('dob')} placeholder="YYYY-MM-DD" maxLength={10} />

      <Pressable onPress={() => setAgreed(!agreed)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
        <Row style={{ alignItems: 'flex-start' }}>
          <Icon name={agreed ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={colors.primary} />
          <Text style={[font.small, { color: colors.textMuted, flex: 1 }]}>{t('agreeTerms')}</Text>
        </Row>
      </Pressable>

      {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
      <Button title={t('createAccount')} onPress={submit} loading={loading} disabled={!agreed} />
      <Notice text="We’ll send a link to verify your email and an OTP to verify your mobile number." />
      <Row style={{ justifyContent: 'center' }} gap={4}>
        <Text style={[font.body, { color: colors.textMuted }]}>{t('haveAccount')}</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={[font.bodyStrong, { color: colors.primary }]}>{t('login')}</Text>
        </Pressable>
      </Row>
    </Screen>
  );
}
