import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button, EmptyState, Header, Input, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { sendPasswordReset } from '@/services/auth';
import { colors, font } from '@/theme';

export default function ForgotPassword() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  if (sent) {
    return (
      <Screen>
        <Header title={t('resetPassword')} />
        <EmptyState
          icon="email-check-outline"
          title="Check your inbox"
          body={`If an account exists for ${email}, you’ll receive a link to reset your password. The link expires in 30 minutes.`}
          action={t('login')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title={t('resetPassword')} />
      <Text style={[font.body, { color: colors.textMuted }]}>Enter the email linked to your account and we’ll send you a reset link.</Text>
      <Input label={t('email')} icon="email-outline" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={error} />
      <Button
        title="Send reset link"
        loading={loading}
        disabled={!email}
        onPress={async () => {
          setLoading(true);
          setError(undefined);
          try {
            await sendPasswordReset(email);
            setSent(true);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setLoading(false);
          }
        }}
      />
    </Screen>
  );
}
