/**
 * Online consultation room (UI prototype).
 * Phase 2: plug in a HIPAA/DPDP-suitable video SDK (e.g. Agora, 100ms, Twilio Video, Daily) for
 * video/audio, and an end-to-end encrypted chat channel; files go to private object storage.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { showMessage } from '@/components/domain';
import { Avatar, Chip, Header, Icon, Row } from '@/components/ui';
import { doctors } from '@/data/catalog';
import { doctorPhoto } from '@/data/images';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, spacing } from '@/theme';
import { initials } from '@/utils/format';

type Msg = { id: string; from: 'me' | 'doctor' | 'system'; text: string };

export default function Consult() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { appointments, addRecord } = useApp();
  const a = appointments.find((x) => x.id === id);
  const doctor = doctors.find((d) => d.id === a?.doctorId);
  const [mode, setMode] = useState<'video' | 'audio' | 'chat'>('chat');
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 's1', from: 'system', text: '🔒 This chat is end-to-end encrypted and saved to your confidential records.' },
    { id: 'd1', from: 'doctor', text: `Namaste ${a?.patient.name ?? ''}. I have reviewed your details. How are you feeling today?` },
  ]);

  if (!a || !doctor) return null;

  const send = () => {
    if (!text.trim()) return;
    setMsgs((m) => [...m, { id: String(Date.now()), from: 'me', text: text.trim() }]);
    setText('');
  };

  const shareReport = () => {
    addRecord({ type: 'report', title: `Report shared with ${doctor.name}`, doctorName: doctor.name, date: a.date, notes: 'Shared during online consultation' });
    setMsgs((m) => [...m, { id: String(Date.now()), from: 'system', text: '📎 Medical report shared securely with the doctor.' }]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md }}>
        <Header title={doctor.name} subtitle="Online consultation · secure" />
        <Row>
          <Chip label="Chat" icon="message-text-outline" selected={mode === 'chat'} onPress={() => setMode('chat')} />
          <Chip label="Audio" icon="phone-outline" selected={mode === 'audio'} onPress={() => setMode('audio')} />
          <Chip label="Video" icon="video-outline" selected={mode === 'video'} onPress={() => setMode('video')} />
        </Row>
      </View>

      {mode !== 'chat' ? (
        <View style={{ flex: 1, padding: spacing.lg }}>
          <LinearGradient colors={['#141618', '#2E3337']} style={styles.call}>
            <Avatar label={initials(doctor.name)} size={110} tint="rgba(255,255,255,0.12)" color="#fff" source={doctorPhoto(doctor.id)} />
            <Text style={[font.h2, { color: '#fff' }]}>{doctor.name}</Text>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.75)' }]}>
              {mode === 'video' ? 'Connecting video…' : 'Connecting audio…'} (prototype)
            </Text>
            {mode === 'video' && !camOff ? (
              <View style={styles.selfView}>
                <Icon name="account" size={40} color="rgba(255,255,255,0.6)" />
              </View>
            ) : null}
          </LinearGradient>
          <Row style={{ justifyContent: 'center', marginTop: spacing.lg }} gap={spacing.xl}>
            <CallBtn icon={muted ? 'microphone-off' : 'microphone'} onPress={() => setMuted(!muted)} />
            {mode === 'video' ? <CallBtn icon={camOff ? 'video-off' : 'video'} onPress={() => setCamOff(!camOff)} /> : null}
            <CallBtn icon="phone-hangup" danger onPress={() => router.back()} />
          </Row>
        </View>
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <FlatList
            data={msgs}
            keyExtractor={(m) => m.id}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
            renderItem={({ item }) =>
              item.from === 'system' ? (
                <Text style={[font.small, { color: colors.textMuted, textAlign: 'center' }]}>{item.text}</Text>
              ) : (
                <View style={[styles.bubble, item.from === 'me' ? styles.me : styles.doc]}>
                  <Text style={[font.body, { color: item.from === 'me' ? '#fff' : colors.text }]}>{item.text}</Text>
                </View>
              )
            }
          />
          <Row style={styles.composer}>
            <Pressable onPress={shareReport} accessibilityLabel="Share medical report" hitSlop={8}>
              <Icon name="paperclip" size={22} color={colors.primary} />
            </Pressable>
            <TextInput value={text} onChangeText={setText} placeholder="Type a message…" placeholderTextColor={colors.textFaint} style={styles.input} onSubmitEditing={send} />
            <Pressable onPress={send} style={styles.send} accessibilityLabel="Send">
              <Icon name="send" size={18} color="#fff" />
            </Pressable>
          </Row>
          <Pressable onPress={() => showMessage('Prescription', 'Your doctor will issue a digital prescription after the consultation. It will appear in My Prescriptions.')}>
            <Text style={[font.tiny, { color: colors.textFaint, textAlign: 'center', paddingBottom: spacing.sm }]}>Digital prescription will be shared after the consult</Text>
          </Pressable>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

function CallBtn({ icon, onPress, danger }: { icon: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.callBtn, danger && { backgroundColor: colors.danger }]}>
      <Icon name={icon} size={26} color={danger ? '#fff' : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  call: { flex: 1, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  selfView: { position: 'absolute', right: 16, bottom: 16, width: 96, height: 132, borderRadius: radius.md, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  callBtn: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '80%', padding: spacing.md, borderRadius: radius.lg },
  me: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  doc: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  composer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.surface },
  input: { flex: 1, minHeight: 42, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted, paddingHorizontal: spacing.lg, fontSize: 15, color: colors.text },
  send: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
