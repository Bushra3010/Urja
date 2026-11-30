import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { Columns, confirmAction, showMessage } from '@/components/common';
import { MedicineEditor } from '@/components/MedicineEditor';
import { Badge, Button, Card, Chip, EmptyState, Header, Input, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { isoAddDays } from '@/services/seed';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDate, toISODate } from '@urja/shared/format';
import type { Dosha, PrescriptionMedicine, PrescriptionTemplate } from '@urja/shared/types';

const DOSHAS: Dosha[] = ['vata', 'pitta', 'kapha'];
const FOLLOW = [7, 14, 21, 30];

export default function NewPrescription() {
  const { appointmentId, patientId: pidParam } = useLocalSearchParams<{ appointmentId?: string; patientId?: string }>();
  const { appointments, patients, templates, savePrescription, saveTemplate } = useDoctor();
  const appt = appointments.find((a) => a.id === appointmentId);
  const patient = patients.find((p) => p.id === (appt?.patient.id ?? pidParam));
  const [today] = useState(() => toISODate(new Date()));

  const [complaints, setComplaints] = useState(appt?.concern ?? '');
  const [bp, setBp] = useState('');
  const [pulse, setPulse] = useState('');
  const [weight, setWeight] = useState('');
  const [vikriti, setVikriti] = useState<Dosha[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState<PrescriptionMedicine[]>([]);
  const [diet, setDiet] = useState('');
  const [lifestyle, setLifestyle] = useState('');
  const [yoga, setYoga] = useState('');
  const [followDays, setFollowDays] = useState<number | null>(21);
  const [notes, setNotes] = useState('');
  const [asTemplate, setAsTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [tplId, setTplId] = useState<string | null>(null);

  if (!patient) {
    return (
      <Screen>
        <Header title="New prescription" />
        <EmptyState icon="account-question-outline" title="Patient not found" />
      </Screen>
    );
  }

  const apply = (t: PrescriptionTemplate) => {
    const go = () => {
      setTplId(t.id);
      setDiagnosis(t.diagnosis);
      setMedicines(t.medicines.map((m) => ({ ...m })));
      setDiet(t.diet ?? '');
      setLifestyle(t.lifestyle ?? '');
      setYoga(t.yoga ?? '');
    };
    if (medicines.length || diagnosis) confirmAction('Replace with template?', 'Diagnosis, medicines and advice will be replaced.', 'Apply', go);
    else go();
  };

  const save = () => {
    const meds = medicines.filter((m) => m.name.trim());
    if (!diagnosis.trim()) return showMessage('Add a diagnosis', 'A diagnosis is required on every prescription.');
    if (!meds.length && !diet.trim() && !lifestyle.trim()) return showMessage('Nothing prescribed', 'Add at least one medicine or diet/lifestyle advice.');
    const conflicts = meds.filter((m) => patient.allergies.some((al) => m.name.toLowerCase().includes(al.toLowerCase())));
    const commit = () => {
      if (asTemplate && templateName.trim()) saveTemplate({ name: templateName.trim(), diagnosis, medicines: meds, diet, lifestyle, yoga });
      const id = savePrescription({
        appointmentId: appt?.id,
        patientId: patient.id,
        patientName: patient.name,
        date: today,
        complaints,
        diagnosis: diagnosis.trim(),
        vikriti,
        vitals: { bp: bp || undefined, pulse: pulse || undefined, weightKg: weight || undefined },
        medicines: meds,
        diet: diet || undefined,
        lifestyle: lifestyle || undefined,
        yoga: yoga || undefined,
        followUpDate: followDays ? isoAddDays(today, followDays) : undefined,
        privateNotes: notes || undefined,
      });
      router.replace(`/prescription/${id}`);
    };
    if (conflicts.length) confirmAction('Possible allergy conflict', `${patient.name} is allergic to ${patient.allergies.join(', ')}. Check: ${conflicts.map((c) => c.name).join(', ')}.`, 'Save anyway', commit, true);
    else confirmAction('Sign and send prescription?', `${patient.name} will receive it in the URJA app${appt ? ' and the appointment will be marked completed' : ''}. It can’t be edited after signing.`, 'Sign & send', commit);
  };

  return (
    <Screen footer={<Button title="Sign & send prescription" icon="draw-pen" onPress={save} />}>
      <Header title="New prescription" subtitle={`${patient.name} · ${patient.age} yrs · ${formatDate(today)}`} />
      {patient.allergies.length ? <Notice tone="danger" icon="alert-outline" text={`Allergies: ${patient.allergies.join(', ')}`} /> : null}

      {templates.length ? (
        <>
          <SectionHeader title="Start from a template" />
          <Row style={{ flexWrap: 'wrap' }}>
            {templates.map((t) => (
              <Chip key={t.id} icon="file-document-outline" label={t.name} selected={tplId === t.id} onPress={() => apply(t)} />
            ))}
          </Row>
        </>
      ) : null}

      <Columns>
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Assessment" />
          <Input label="Chief complaints" multiline value={complaints} onChangeText={setComplaints} placeholder="Symptoms and duration" />
          <Row>
            <Input style={{ flex: 1 }} label="BP" value={bp} onChangeText={setBp} placeholder="120/80" />
            <Input style={{ flex: 1 }} label="Pulse" value={pulse} onChangeText={setPulse} keyboardType="number-pad" placeholder="72" />
            <Input style={{ flex: 1 }} label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="—" />
          </Row>
          <Text style={[font.smallStrong, { color: colors.textMuted }]}>Vikriti (current dosha imbalance)</Text>
          <Row>
            {DOSHAS.map((d) => (
              <Chip key={d} label={d[0].toUpperCase() + d.slice(1)} selected={vikriti.includes(d)} onPress={() => setVikriti(vikriti.includes(d) ? vikriti.filter((x) => x !== d) : [...vikriti, d])} />
            ))}
            {patient.prakriti?.length ? <Badge label={`PRAKRITI: ${patient.prakriti.join('-').toUpperCase()}`} tone="neutral" /> : null}
          </Row>
          <Input label="Diagnosis *" multiline value={diagnosis} onChangeText={setDiagnosis} placeholder="e.g. Amlapitta — Pitta aggravation" />

          <SectionHeader title="Advice" />
          <Input label="Diet (pathya / apathya)" multiline value={diet} onChangeText={setDiet} />
          <Input label="Lifestyle" multiline value={lifestyle} onChangeText={setLifestyle} />
          <Input label="Yoga & pranayama" multiline value={yoga} onChangeText={setYoga} />
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title={`Medicines (${medicines.length})`} />
          <MedicineEditor value={medicines} onChange={setMedicines} />

          <SectionHeader title="Follow-up" />
          <Row style={{ flexWrap: 'wrap' }}>
            {FOLLOW.map((d) => (
              <Chip key={d} label={`${d} days`} selected={followDays === d} onPress={() => setFollowDays(d)} />
            ))}
            <Chip label="Not needed" selected={followDays === null} onPress={() => setFollowDays(null)} />
          </Row>
          {followDays ? <Text style={[font.small, { color: colors.textMuted }]}>Patient is reminded to book around {formatDate(isoAddDays(today, followDays))}.</Text> : null}

          <Input label="Private notes (only you can see these)" multiline value={notes} onChangeText={setNotes} icon="lock-outline" />

          <Card>
            <Row>
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong}>Save as template</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>Reuse diagnosis, medicines and advice later.</Text>
              </View>
              <Switch value={asTemplate} onValueChange={setAsTemplate} trackColor={{ true: colors.primary }} accessibilityLabel="Save as template" />
            </Row>
            {asTemplate ? <Input style={{ marginTop: spacing.sm }} placeholder="Template name" value={templateName} onChangeText={setTemplateName} /> : null}
          </Card>
        </View>
      </Columns>
    </Screen>
  );
}
