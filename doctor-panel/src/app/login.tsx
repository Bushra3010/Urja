import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Segmented, useWide } from '@/components/common';
import { brandImages } from '@/data/images';
import { Button, Chip, Icon, Input, Notice, Row } from '@/components/ui';
import { languages, useT } from '@/i18n';
import { DEMO_OTP, DEMO_PASSWORD, doctorAccounts, isValidEmail, isValidPhone, loginWithEmail, requestOtp, verifyOtp } from '@/services/auth';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, radius, spacing } from '@/theme';

type Step = 'phone' | 'otp' | 'email' | 'forgot';

export default function Login() {
  const t = useT();
  const wide = useWide();
  const { signedIn, signIn, language, setLanguage } = useDoctor();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (signedIn) return <Redirect href="/" />;

  const go = (s: Step) => {
    setStep(s);
    setError('');
    setInfo('');
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const onSendOtp = () =>
    run(async () => {
      if (!isValidPhone(phone)) return setError('Enter a valid 10-digit mobile number.');
      const r = await requestOtp(phone);
      if (!r.ok) return setError(r.error);
      go('otp');
      setInfo(`OTP sent to +91 ${phone}`);
    });

  const onVerify = () =>
    run(async () => {
      const r = await verifyOtp(phone, otp);
      if (!r.ok) return setError(r.error);
      signIn(r.doctorId);
      router.replace('/');
    });

  const onEmail = () =>
    run(async () => {
      if (!isValidEmail(email)) return setError('Enter a valid email address.');
      const r = await loginWithEmail(email, password);
      if (!r.ok) return setError(r.error);
      signIn(r.doctorId);
      router.replace('/');
    });

  const onForgot = () =>
    run(async () => {
      if (!isValidEmail(email)) return setError('Enter your registered email.');
      await new Promise((r) => setTimeout(r, 500));
      go('email');
      setInfo(`If ${email} is registered, a reset link has been sent.`);
    });

  const brand = (
    <LinearGradient colors={['#FFFFFF', '#FFFFFF']} style={[styles.brand, wide && styles.brandWide]}>
      <Image source={brandImages.logo} style={wide ? styles.logoWide : styles.logo} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
      <View style={styles.pill}>
        <Icon name="stethoscope" size={16} color="#fff" />
        <Text style={[font.smallStrong, { color: '#fff' }]}>Doctor Panel</Text>
      </View>
      <Text style={[font.body, { color: colors.textMuted, textAlign: wide ? 'left' : 'center' }]}>
        Your appointments, patients, prescriptions and availability in one place.
      </Text>
      {wide ? (
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          {['Today’s queue and online consults', 'Digital Ayurvedic prescriptions', 'Clinic timings, online hours and leave', 'Confidential patient records'].map((x) => (
            <Row key={x}>
              <Icon name="check-circle" size={18} color={colors.primary} />
              <Text style={[font.body, { color: colors.text }]}>{x}</Text>
            </Row>
          ))}
        </View>
      ) : null}
    </LinearGradient>
  );

  const demo = doctorAccounts[0];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.wrap, wide && styles.wrapWide]} keyboardShouldPersistTaps="handled">
          {brand}
          <View style={[styles.form, wide && { flex: 1, maxWidth: 440 }]}>
            <View>
              <Text style={font.h1}>{t('login')}</Text>
              <Text style={[font.body, { color: colors.textMuted }]}>{t('loginSub')}</Text>
            </View>

            {step === 'phone' || step === 'email' ? (
              <Segmented
                options={[
                  { value: 'phone', label: t('mobile') },
                  { value: 'email', label: t('email') },
                ]}
                value={step}
                onChange={(v) => go(v)}
              />
            ) : null}

            {info ? <Notice tone="success" icon="check-circle-outline" text={info} /> : null}
            {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}

            {step === 'phone' ? (
              <>
                <Input label="Mobile number" icon="phone-outline" keyboardType="phone-pad" maxLength={10} value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, ''))} placeholder="10-digit mobile number" onSubmitEditing={onSendOtp} />
                <Button title={t('sendOtp')} onPress={onSendOtp} loading={busy} />
              </>
            ) : null}

            {step === 'otp' ? (
              <>
                <Input label="6-digit OTP" icon="lock-outline" keyboardType="number-pad" maxLength={6} value={otp} onChangeText={(v) => setOtp(v.replace(/\D/g, ''))} placeholder="••••••" autoFocus onSubmitEditing={onVerify} />
                <Button title={t('verify')} onPress={onVerify} loading={busy} disabled={otp.length !== 6} />
                <Row style={{ justifyContent: 'space-between' }}>
                  <Button title="Change number" variant="ghost" size="sm" onPress={() => go('phone')} />
                  <Button title="Resend OTP" variant="ghost" size="sm" onPress={() => setInfo(`OTP re-sent to +91 ${phone}`)} />
                </Row>
              </>
            ) : null}

            {step === 'email' ? (
              <>
                <Input label="Email" icon="email-outline" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} placeholder="name@urja.health" />
                <Input label={t('password')} icon="lock-outline" secureTextEntry value={password} onChangeText={setPassword} placeholder="Password" onSubmitEditing={onEmail} />
                <Button title={t('signIn')} onPress={onEmail} loading={busy} />
                <Button title={t('forgotPassword')} variant="ghost" size="sm" onPress={() => go('forgot')} />
              </>
            ) : null}

            {step === 'forgot' ? (
              <>
                <Text style={[font.body, { color: colors.textMuted }]}>Enter your registered email and we’ll send a link to reset your password.</Text>
                <Input label="Email" icon="email-outline" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} placeholder="name@urja.health" />
                <Button title="Send reset link" onPress={onForgot} loading={busy} />
                <Button title="Back to sign in" variant="ghost" size="sm" onPress={() => go('email')} />
              </>
            ) : null}

            <Notice
              icon="shield-account-outline"
              text="Doctor accounts are created and verified by URJA Admin. New doctor? Contact partners@urja.health."
            />
            {__DEV__ || process.env.EXPO_PUBLIC_DEMO === "1" ? (
              <Text style={[font.small, { color: colors.textFaint }]}>
                [Demo] Mobile {demo.phone} → OTP {DEMO_OTP}, or {demo.email} / {DEMO_PASSWORD}. Numbers 9800000001–06 sign in as the six catalog doctors.
              </Text>
            ) : null}

            <Row style={{ flexWrap: 'wrap' }}>
              {languages.map((l) => (
                <Chip key={l.code} label={l.native} selected={language === l.code} onPress={() => setLanguage(l.code)} />
              ))}
            </Row>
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
