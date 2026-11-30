import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Card, Header, Icon, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { formatDateTime } from '@urja/shared/format';

const label = { viewed_record: 'Opened record', viewed_report: 'Viewed report', wrote_prescription: 'Wrote prescription', joined_consult: 'Joined consultation' } as const;
const icon = { viewed_record: 'folder-account-outline', viewed_report: 'file-eye-outline', wrote_prescription: 'file-document-edit-outline', joined_consult: 'video-outline' } as const;

export default function Privacy() {
  const { accessLog, patients } = useDoctor();
  return (
    <Screen>
      <Header title="Privacy & data access" />
      <Card style={{ gap: spacing.sm }}>
        {[
          'You only see patients who booked with you, and only reports they chose to share.',
          'Every record you open is logged. URJA Admin can audit this log.',
          'Patient phone numbers are masked until you tap Show.',
          'Private notes on prescriptions are never shown to the patient.',
          'Don’t share screenshots of patient data outside URJA.',
        ].map((x) => (
          <Row key={x} style={{ alignItems: 'flex-start' }}>
            <Icon name="check-circle-outline" size={18} color={colors.success} />
            <Text style={[font.body, { flex: 1 }]}>{x}</Text>
          </Row>
        ))}
      </Card>
      <SectionHeader title={`Your access log (${accessLog.length})`} />
      {accessLog.length ? (
        <Card padded={false}>
          {accessLog.slice(0, 50).map((e, i) => (
            <Row key={e.id} style={{ padding: spacing.md, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
              <Icon name={icon[e.action]} size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong} onPress={() => router.push(`/patient/${e.patientId}`)}>{patients.find((p) => p.id === e.patientId)?.name ?? 'Patient'}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{label[e.action]} · {formatDateTime(e.at)}</Text>
              </View>
            </Row>
          ))}
        </Card>
      ) : (
        <Notice text="No records opened yet on this device." />
      )}
    </Screen>
  );
}
