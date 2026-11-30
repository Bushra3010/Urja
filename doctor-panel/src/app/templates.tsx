import { Text } from 'react-native';

import { confirmAction } from '@/components/common';
import { timingLabel } from '@/components/MedicineEditor';
import { Badge, Button, Card, EmptyState, Header, Row, Screen } from '@/components/ui';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';

export default function Templates() {
  const { templates, deleteTemplate } = useDoctor();
  return (
    <Screen>
      <Header title="Prescription templates" subtitle="Apply one while writing a prescription" />
      {templates.length ? (
        templates.map((t) => (
          <Card key={t.id} style={{ gap: spacing.sm }}>
            <Row>
              <Text style={[font.bodyStrong, { flex: 1 }]}>{t.name}</Text>
              <Badge label={`${t.medicines.length} MED`} tone="neutral" />
            </Row>
            <Text style={[font.small, { color: colors.textMuted }]}>{t.diagnosis}</Text>
            {t.medicines.map((m, i) => (
              <Text key={i} style={font.small}>• {m.name} — {m.dose}, {m.frequency}, {timingLabel[m.timing]}, {m.durationDays} days</Text>
            ))}
            <Button title="Delete" variant="ghost" size="sm" icon="trash-can-outline" style={{ alignSelf: 'flex-start' }} onPress={() => confirmAction('Delete template?', t.name, 'Delete', () => deleteTemplate(t.id), true)} />
          </Card>
        ))
      ) : (
        <EmptyState icon="file-document-multiple-outline" title="No templates" body="Turn on “Save as template” when writing a prescription." />
      )}
    </Screen>
  );
}
