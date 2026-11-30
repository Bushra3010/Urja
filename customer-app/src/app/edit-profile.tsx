import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Badge, Button, Chip, Header, Input, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { isValidEmail } from '@/services/auth';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';
import type { User } from '@/types';

export default function EditProfile() {
  const t = useT();
  const { user, updateUser } = useApp();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [dob, setDob] = useState(user?.dob ?? '');
  const [gender, setGender] = useState<User['gender']>(user?.gender);
  const [error, setError] = useState<string>();
  if (!user) return null;

  const save = () => {
    if (name.trim().length < 2) return setError('Please enter your name');
    if (email && !isValidEmail(email)) return setError('Enter a valid email');
    updateUser({
      name: name.trim(),
      email: email || undefined,
      phone: phone || undefined,
      dob: dob || undefined,
      gender,
      emailVerified: email === user.email ? user.emailVerified : false,
      phoneVerified: phone === user.phone ? user.phoneVerified : false,
    });
    router.back();
  };

  return (
    <Screen footer={<Button title={t('save')} onPress={save} />}>
      <Header title={t('editProfile')} />
      <Input label={t('fullName')} value={name} onChangeText={setName} error={error} />
      <View style={{ gap: spacing.xs }}>
        <Input label={t('email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        {email ? <Badge label={user.emailVerified && email === user.email ? 'VERIFIED' : 'VERIFICATION PENDING'} tone={user.emailVerified && email === user.email ? 'success' : 'warning'} /> : null}
      </View>
      <View style={{ gap: spacing.xs }}>
        <Input label={t('mobileNumber')} value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, ''))} keyboardType="phone-pad" maxLength={10} />
        {phone ? <Badge label={user.phoneVerified && phone === user.phone ? 'VERIFIED' : 'OTP VERIFICATION PENDING'} tone={user.phoneVerified && phone === user.phone ? 'success' : 'warning'} /> : null}
      </View>
      <Text style={[font.smallStrong, { color: colors.textMuted }]}>{t('gender')}</Text>
      <Row>
        {(['male', 'female', 'other'] as const).map((g) => (
          <Chip key={g} label={g} selected={gender === g} onPress={() => setGender(g)} />
        ))}
      </Row>
      <Input label={t('dob')} value={dob} onChangeText={setDob} placeholder="YYYY-MM-DD" maxLength={10} />
    </Screen>
  );
}
