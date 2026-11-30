/** Profile + account form, used to add a doctor and to edit one. */
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import type { Doctor, DoctorAccount } from '@urja/shared/types';
import { colors, font, spacing } from '@/theme';
import { Columns } from './common';
import { Button, Card, Chip, Input, Notice, Row } from './ui';

const LANGS = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Kannada'];
const SPECIALIZATIONS = ['Sexual Wellness & Infertility', 'Panchakarma & Joint Care', 'Skin & Hair', "Women's Health", "Men's Health", 'Digestive & Metabolic Health', 'General Ayurveda'];

export type DoctorFormValue = {
  doctor: Doctor;
  account: Pick<DoctorAccount, 'phone' | 'email' | 'registrationNo'>;
};

export function DoctorForm({ initial, submitLabel, onSubmit, onCancel }: { initial: DoctorFormValue; submitLabel: string; onSubmit: (v: DoctorFormValue) => string | void; onCancel?: () => void }) {
  const [d, setD] = useState(initial.doctor);
  const [acc, setAcc] = useState(initial.account);
  const [exp, setExp] = useState(String(initial.doctor.experienceYears || ''));
  const [online, setOnline] = useState(String(initial.doctor.fees.online || ''));
  const [offline, setOffline] = useState(String(initial.doctor.fees.offline || ''));
  const [error, setError] = useState('');
  const set = (p: Partial<Doctor>) => setD((x) => ({ ...x, ...p }));

  const submit = () => {
    const phone = acc.phone.replace(/\D/g, '');
    if (d.name.trim().length < 4) return setError('Enter the doctor’s full name.');
    if (!d.qualification.trim()) return setError('Enter qualifications (e.g. BAMS, MD).');
    if (!acc.registrationNo.trim()) return setError('Enter the Ayurveda council registration number.');
    if (!/^[6-9]\d{9}$/.test(phone)) return setError('Enter a valid 10-digit mobile number. The doctor signs in with it.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(acc.email.trim())) return setError('Enter a valid email.');
    if (!d.onlineAvailable && !d.offlineAvailable) return setError('Turn on online consultations, clinic visits or both.');
    const fees = { online: Number(online) || 0, offline: Number(offline) || 0 };
    if ((d.onlineAvailable && fees.online < 100) || (d.offlineAvailable && fees.offline < 100)) return setError('Enter a fee of at least ₹100 for each consultation type offered.');
    if (!d.languages.length) return setError('Pick at least one language.');
    const err = onSubmit({
      doctor: { ...d, name: d.name.trim().replace(/^(dr\.?\s*)?/i, 'Dr. '), qualification: d.qualification.trim(), about: d.about.trim(), experienceYears: Number(exp) || 0, fees },
      account: { phone, email: acc.email.trim().toLowerCase(), registrationNo: acc.registrationNo.trim() },
    });
    if (err) setError(err);
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <Columns>
        <Card style={{ gap: spacing.md }}>
          <Text style={font.h3}>Profile (shown to patients)</Text>
          <Input label="Full name" value={d.name} onChangeText={(v) => set({ name: v })} placeholder="Dr. First Last" />
          <Input label="Qualifications" value={d.qualification} onChangeText={(v) => set({ qualification: v })} placeholder="BAMS, MD (Kayachikitsa)" />
          <Input label="Years of experience" value={exp} onChangeText={(v) => setExp(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} />
          <Text style={[font.smallStrong, { color: colors.textMuted }]}>Specialisation</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {SPECIALIZATIONS.map((x) => (
              <Chip key={x} label={x} selected={d.specialization === x} onPress={() => set({ specialization: x })} />
            ))}
          </Row>
          <Text style={[font.smallStrong, { color: colors.textMuted }]}>Languages</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {LANGS.map((x) => (
              <Chip key={x} label={x} selected={d.languages.includes(x)} onPress={() => set({ languages: d.languages.includes(x) ? d.languages.filter((l) => l !== x) : [...d.languages, x] })} />
            ))}
          </Row>
          <Input label="About" value={d.about} onChangeText={(v) => set({ about: v })} multiline placeholder="Short introduction patients will read" />
        </Card>

        <View style={{ gap: spacing.lg }}>
          <Card style={{ gap: spacing.md }}>
            <Text style={font.h3}>Consultations & fees</Text>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={font.body}>Online consultations</Text>
              <Switch value={d.onlineAvailable} onValueChange={(v) => set({ onlineAvailable: v })} trackColor={{ true: colors.primary }} accessibilityLabel="Online consultations" />
            </Row>
            {d.onlineAvailable ? <Input label="Online fee (₹)" value={online} onChangeText={(v) => setOnline(v.replace(/\D/g, ''))} keyboardType="number-pad" /> : null}
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={font.body}>Clinic visits</Text>
              <Switch value={d.offlineAvailable} onValueChange={(v) => set({ offlineAvailable: v })} trackColor={{ true: colors.primary }} accessibilityLabel="Clinic visits" />
            </Row>
            {d.offlineAvailable ? <Input label="Clinic fee (₹)" value={offline} onChangeText={(v) => setOffline(v.replace(/\D/g, ''))} keyboardType="number-pad" /> : null}
            <Text style={[font.small, { color: colors.textFaint }]}>Clinic days, timings and online hours are set by the doctor in the Doctor Panel.</Text>
          </Card>

          <Card style={{ gap: spacing.md }}>
            <Text style={font.h3}>Account (private)</Text>
            <Input label="Mobile number (used to sign in)" value={acc.phone} onChangeText={(v) => setAcc({ ...acc, phone: v.replace(/\D/g, '') })} keyboardType="phone-pad" maxLength={10} />
            <Input label="Email" value={acc.email} onChangeText={(v) => setAcc({ ...acc, email: v })} keyboardType="email-address" autoCapitalize="none" />
            <Input label="Council registration no." value={acc.registrationNo} onChangeText={(v) => setAcc({ ...acc, registrationNo: v })} autoCapitalize="characters" />
          </Card>
        </View>
      </Columns>
      {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
      <Row style={{ justifyContent: 'flex-end' }}>
        {onCancel ? <Button title="Cancel" variant="ghost" onPress={onCancel} /> : null}
        <Button title={submitLabel} onPress={submit} />
      </Row>
    </View>
  );
}
