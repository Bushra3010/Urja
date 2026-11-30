import { useState } from 'react';
import { Text } from 'react-native';

import { goBack, showMessage } from '@/components/common';
import { Badge, Button, Card, Chip, Header, Input, KeyValue, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDateTime, rupees } from '@urja/shared/format';

const LANGS = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Kannada', 'Telugu'];

export default function Profile() {
  const me = useMe();
  const { updateProfile, changeRequests } = useDoctor();
  const [about, setAbout] = useState(me.about);
  const [langs, setLangs] = useState<string[]>(me.languages);
  const [online, setOnline] = useState(String(me.fees.online));
  const [offline, setOffline] = useState(String(me.fees.offline));
  const [qualification, setQualification] = useState(me.qualification);

  const save = () => {
    const on = Number(online);
    const off = Number(offline);
    if (!Number.isFinite(on) || !Number.isFinite(off) || on < 0 || off < 0) return showMessage('Check the fees', 'Fees must be numbers.');
    if (!langs.length) return showMessage('Pick at least one language');
    const requests = [];
    if (on !== me.fees.online || off !== me.fees.offline) requests.push({ field: 'fees' as const, from: `Online ${rupees(me.fees.online)} / Clinic ${rupees(me.fees.offline)}`, to: `Online ${rupees(on)} / Clinic ${rupees(off)}`, proposedFees: { online: on, offline: off } });
    if (qualification.trim() !== me.qualification) requests.push({ field: 'qualification' as const, from: me.qualification, to: qualification.trim() });
    updateProfile({ about: about.trim(), languages: langs }, requests);
    showMessage('Profile saved', requests.length ? 'Fee and qualification changes go live after URJA Admin approves them.' : undefined);
    goBack('/more');
  };

  const recent = changeRequests.slice(0, 4);

  return (
    <Screen footer={<Button title="Save profile" onPress={save} />}>
      <Header title="My profile" subtitle="As patients see it in the URJA app" />
      <Card style={{ gap: spacing.sm }}>
        <KeyValue k="Name" v={me.name} />
        <KeyValue k="Specialisation" v={me.specialization} />
        <KeyValue k="Experience" v={`${me.experienceYears} years`} />
        <Text style={[font.small, { color: colors.textFaint }]}>Name, specialisation and registration are verified by URJA Admin. Contact support to change them.</Text>
      </Card>

      <SectionHeader title="About you" />
      <Input multiline value={about} onChangeText={setAbout} style={{ minHeight: 100 }} />

      <SectionHeader title="Languages you consult in" />
      <Row style={{ flexWrap: 'wrap' }}>
        {LANGS.map((l) => (
          <Chip key={l} label={l} selected={langs.includes(l)} onPress={() => setLangs(langs.includes(l) ? langs.filter((x) => x !== l) : [...langs, l])} />
        ))}
      </Row>

      <SectionHeader title="Needs admin approval" />
      <Input label="Qualification" value={qualification} onChangeText={setQualification} />
      <Row>
        <Input style={{ flex: 1 }} label="Online fee (₹)" keyboardType="number-pad" value={online} onChangeText={(v) => setOnline(v.replace(/\D/g, ''))} />
        <Input style={{ flex: 1 }} label="Clinic fee (₹)" keyboardType="number-pad" value={offline} onChangeText={(v) => setOffline(v.replace(/\D/g, ''))} />
      </Row>
      <Notice text="New fees apply only to bookings made after approval. Existing bookings keep the fee the patient paid." />

      {recent.length ? (
        <>
          <SectionHeader title="Change requests" />
          {recent.map((r) => (
            <Card key={r.id} style={{ gap: 2 }}>
              <Row>
                <Text style={[font.bodyStrong, { flex: 1, textTransform: 'capitalize' }]}>{r.field}</Text>
                <Badge label={r.status.toUpperCase()} tone={r.status === 'pending' ? 'info' : r.status === 'approved' ? 'success' : 'danger'} />
              </Row>
              <Text style={[font.small, { color: colors.textMuted }]}>{r.from} → {r.to}</Text>
              <Text style={[font.tiny, { color: colors.textFaint }]}>{formatDateTime(r.at)}</Text>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
