import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Segmented, useWide } from '@/components/common';
import { Avatar, Badge, Button, Card, EmptyState, Header, Icon, Input, Notice, Row, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, radius, spacing } from '@/theme';
import { formatDate, initials } from '@urja/shared/format';

type Mode = 'video' | 'audio' | 'chat';
const QUICK = ['Can you hear me clearly?', 'Please share your latest reports.', 'I’m writing your prescription now.', 'Please show the affected area on camera.'];

export default function ConsultRoom() {
  const t = useT();
  const wide = useWide();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { appointments, reports, patients, messages, sendMessage, logAccess } = useDoctor();
  const a = appointments.find((x) => x.id === id);
  const [mode, setMode] = useState<Mode>('video');
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [inCall, setInCall] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [text, setText] = useState('');

  const patientId = a?.patient.id;
  useEffect(() => {
    if (patientId) logAccess(patientId, 'joined_consult');
  }, [patientId, logAccess]);

  useEffect(() => {
    if (!inCall || mode === 'chat') return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [inCall, mode]);

  if (!a) {
    return (
      <Screen>
        <Header title="Consultation" />
        <EmptyState icon="video-off-outline" title="Consultation not found" />
      </Screen>
    );
  }

  const profile = patients.find((p) => p.id === a.patient.id);
  const shared = reports.filter((r) => r.patientId === a.patient.id);
  const thread = [
    { id: 'm0', from: 'patient' as const, text: a.concern ? `Hello doctor. ${a.concern}.` : 'Hello doctor.', at: a.createdAt },
    ...(messages[a.id] ?? []),
  ];
  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const send = (msg: string) => {
    if (!msg.trim()) return;
    sendMessage(a.id, msg.trim());
    setText('');
  };

  const stage = (
    <View style={[styles.stage, mode === 'audio' && { backgroundColor: colors.primaryDark }]}>
      {inCall ? (
        <>
          <Avatar label={initials(a.patient.name)} size={96} tint="rgba(255,255,255,0.12)" color="#fff" />
          <Text style={[font.h3, { color: '#fff' }]}>{a.patient.name}</Text>
          <Text style={[font.small, { color: 'rgba(255,255,255,0.75)' }]}>{mode === 'video' ? 'Video' : 'Audio'} · {mmss} · End-to-end encrypted</Text>
          {mode === 'video' ? (
            <View style={styles.self}>
              <Icon name={camOff ? 'video-off' : 'account'} size={28} color="rgba(255,255,255,0.7)" />
              <Text style={[font.tiny, { color: 'rgba(255,255,255,0.7)' }]}>You</Text>
            </View>
          ) : null}
          <Row gap={spacing.lg} style={{ position: 'absolute', bottom: spacing.lg }}>
            <CallBtn icon={muted ? 'microphone-off' : 'microphone'} label={muted ? 'Unmute' : 'Mute'} onPress={() => setMuted(!muted)} active={muted} />
            {mode === 'video' ? <CallBtn icon={camOff ? 'video-off' : 'video'} label={camOff ? 'Camera on' : 'Camera off'} onPress={() => setCamOff(!camOff)} active={camOff} /> : null}
            <CallBtn icon="phone-hangup" label="End call" danger onPress={() => setInCall(false)} />
          </Row>
        </>
      ) : (
        <>
          <Icon name="phone-check" size={40} color="#fff" />
          <Text style={[font.h3, { color: '#fff' }]}>Call ended · {mmss}</Text>
          <Row>
            <Button title="Rejoin" variant="onDark" size="sm" onPress={() => setInCall(true)} />
            <Button title={t('writePrescription')} variant="gold" size="sm" icon="file-document-edit-outline" onPress={() => router.replace({ pathname: '/prescription/new', params: { appointmentId: a.id } })} />
          </Row>
        </>
      )}
    </View>
  );

  const chat = (
    <Card style={{ gap: spacing.md, flex: 1 }}>
      <Text style={font.h3}>Secure chat</Text>
      <ScrollView style={{ maxHeight: wide ? 360 : 280 }} contentContainerStyle={{ gap: spacing.sm }}>
        {thread.map((m) => (
          <View key={m.id} style={[styles.bubble, m.from === 'doctor' ? styles.mine : styles.theirs]}>
            <Text style={[font.body, { color: m.from === 'doctor' ? '#fff' : colors.text }]}>{m.text}</Text>
          </View>
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {QUICK.map((q) => (
          <Pressable key={q} onPress={() => send(q)} style={styles.quick}>
            <Text style={[font.small, { color: colors.primary }]}>{q}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Row>
        <Input style={{ flex: 1 }} placeholder="Type a message" value={text} onChangeText={setText} onSubmitEditing={() => send(text)} />
        <Button title="Send" icon="send" size="sm" onPress={() => send(text)} disabled={!text.trim()} />
      </Row>
    </Card>
  );

  const side = (
    <View style={{ gap: spacing.md }}>
      <Card style={{ gap: spacing.xs }}>
        <Text style={font.h3}>{a.patient.name}</Text>
        <Text style={[font.small, { color: colors.textMuted }]}>{a.patient.age} yrs · {a.patient.gender}</Text>
        {profile?.conditions.length ? <Text style={font.small}>Conditions: {profile.conditions.join(', ')}</Text> : null}
        {profile?.allergies.length ? <Badge label={`ALLERGY: ${profile.allergies.join(', ').toUpperCase()}`} tone="danger" /> : null}
      </Card>
      <Text style={font.h3}>Shared reports</Text>
      {shared.length ? (
        shared.map((r) => (
          <Card key={r.id} style={{ gap: 2 }} onPress={() => logAccess(r.patientId, 'viewed_report')}>
            <Row>
              <Icon name={r.kind === 'scan' ? 'radiology-box-outline' : 'test-tube'} size={20} color={colors.primary} />
              <Text style={[font.bodyStrong, { flex: 1 }]}>{r.title}</Text>
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]}>{formatDate(r.date)}{r.summary ? ` · ${r.summary}` : ''}</Text>
          </Card>
        ))
      ) : (
        <Text style={[font.small, { color: colors.textMuted }]}>No reports shared yet. Ask the patient to upload from Medical Records.</Text>
      )}
    </View>
  );

  return (
    <Screen
      footer={
        <Row>
          <Button title={t('viewRecord')} variant="secondary" icon="folder-account-outline" onPress={() => router.push(`/patient/${a.patient.id}`)} style={{ flex: 1 }} />
          <Button title={t('writePrescription')} icon="file-document-edit-outline" onPress={() => router.push({ pathname: '/prescription/new', params: { appointmentId: a.id } })} style={{ flex: 1 }} />
        </Row>
      }
    >
      <Header title="Online consultation" subtitle={`${a.patient.name} · ${a.id}`} />
      <Segmented
        options={[
          { value: 'video', label: 'Video' },
          { value: 'audio', label: 'Audio' },
          { value: 'chat', label: 'Chat only' },
        ]}
        value={mode}
        onChange={setMode}
      />
      {a.status !== 'confirmed' ? <Notice tone="warning" text="This appointment is no longer active. You can still review the chat." /> : null}
      {wide ? (
        <Row gap={spacing.lg} style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 3, gap: spacing.lg }}>
            {mode !== 'chat' ? stage : null}
            {chat}
          </View>
          <View style={{ flex: 2 }}>{side}</View>
        </Row>
      ) : (
        <>
          {mode !== 'chat' ? stage : null}
          {chat}
          {side}
        </>
      )}
      <Text style={[font.small, { color: colors.textFaint }]}>Prototype: video/audio are simulated. Production uses an encrypted video SDK; calls are never recorded without consent.</Text>
    </Screen>
  );
}

function CallBtn({ icon, label, onPress, active, danger }: { icon: string; label: string; onPress: () => void; active?: boolean; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="button" style={[styles.callBtn, active && { backgroundColor: '#fff' }, danger && { backgroundColor: colors.danger }]}>
      <Icon name={icon} size={24} color={active ? colors.primaryDark : '#fff'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: { height: 340, borderRadius: radius.lg, backgroundColor: '#18231E', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, overflow: 'hidden' },
  self: { position: 'absolute', top: spacing.md, right: spacing.md, width: 86, height: 116, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', gap: 4 },
  callBtn: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '82%', padding: spacing.md, borderRadius: radius.md },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surfaceMuted, borderBottomLeftRadius: 4 },
  quick: { borderWidth: 1, borderColor: colors.primaryLight, backgroundColor: colors.primaryLight, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
});
