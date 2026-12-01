import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';

import { finishAuth } from '@/components/domain';
import { Button, Header, Notice, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { requestOtp, verifyOtp } from '@/services/auth';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, radius, spacing } from '@/theme';

const LEN = 6;

export default function Otp() {
  const t = useT();
  const { phone = '', next } = useLocalSearchParams<{ phone: string; next?: string }>();
  const { signIn } = useApp();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(30);
  const inputRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const verify = async (value = code) => {
    setError(undefined);
    setLoading(true);
    try {
      const user = await verifyOtp(phone, value);
      signIn(user);
      finishAuth(next);
    } catch (e) {
      setError((e as Error).message);
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header title={t('verifyOtp')} />
      <Text style={[font.body, { color: colors.textMuted }]}>
        {t('enterOtp')} <Text style={{ color: colors.text, fontWeight: '700', fontFamily: ff('700') }}>+91 {phone}</Text>
      </Text>

      <Pressable onPress={() => inputRef.current?.focus()} style={styles.boxes}>
        {Array.from({ length: LEN }).map((_, i) => (
          <View key={i} style={[styles.box, code.length === i && styles.boxActive, !!error && { borderColor: colors.danger }]}>
            <Text style={font.h2}>{code[i] ?? ''}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={inputRef}
        value={code}
        onChangeText={(v) => {
          const clean = v.replace(/\D/g, '').slice(0, LEN);
          setCode(clean);
          if (clean.length === LEN) verify(clean);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
        maxLength={LEN}
        style={styles.hidden}
        accessibilityLabel="One-time password"
      />
      {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}

      <Button title={t('verifyOtp')} onPress={() => verify()} loading={loading} disabled={code.length !== LEN} />

      <Pressable
        disabled={seconds > 0}
        onPress={async () => {
          await requestOtp(phone);
          setSeconds(30);
        }}
        style={{ alignSelf: 'center' }}
      >
        <Text style={[font.bodyStrong, { color: seconds > 0 ? colors.textFaint : colors.primary }]}>
          {seconds > 0 ? `${t('resendOtp')} in 0:${String(seconds).padStart(2, '0')}` : t('resendOtp')}
        </Text>
      </Pressable>
      <Notice icon="shield-check-outline" tone="success" text="Your number is used only for login and appointment updates. We never share it." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  box: { flex: 1, aspectRatio: 0.9, maxWidth: 56, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  boxActive: { borderColor: colors.primary },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
});
