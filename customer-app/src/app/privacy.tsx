import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, Text } from 'react-native';

import { confirmAction } from '@/components/domain';
import { Button, Card, Divider, Header, ListItem, Notice, Screen, SectionHeader } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';

const POLICY = `URJA collects only the information needed to provide consultations, deliver orders and comply with law. Medical records are encrypted at rest and in transit and are shared only with doctors you consult. We never sell your data. You can download or delete your data at any time. This policy follows India's Digital Personal Data Protection Act, 2023 and Telemedicine Practice Guidelines.`;
const TERMS = `By using URJA you agree that consultations are provided by independent registered Ayurvedic practitioners. In emergencies, contact the nearest hospital. Product information is not a substitute for medical advice. Orders and refunds follow the refund policy shown at checkout.`;

export default function Privacy() {
  const { user, consents, setConsents, deleteAccount } = useApp();
  const [show, setShow] = useState<'policy' | 'terms' | null>(null);

  return (
    <Screen>
      <Header title="Privacy & security" />
      <Notice tone="success" icon="shield-lock-outline" text="Secure OTP login · Encrypted patient data · Confidential medical records · PCI-DSS payment gateway" />

      <SectionHeader title="Consent management" />
      <Card padded={false}>
        <ListItem icon="stethoscope" title="Share records with my consulting doctors" subtitle="Required for consultations" right={<Switch value disabled trackColor={{ true: colors.primary }} />} />
        <Divider />
        <ListItem icon="chart-box-outline" title="Anonymised data for service improvement" right={<Switch value={consents.dataSharing} onValueChange={(v) => setConsents({ dataSharing: v })} trackColor={{ true: colors.primary }} />} />
        <Divider />
        <ListItem icon="bullhorn-outline" title="Marketing & offers" right={<Switch value={consents.marketing} onValueChange={(v) => setConsents({ marketing: v })} trackColor={{ true: colors.primary }} />} />
        <Divider />
        <ListItem icon="whatsapp" title="WhatsApp updates" right={<Switch value={consents.whatsapp} onValueChange={(v) => setConsents({ whatsapp: v })} trackColor={{ true: colors.primary }} />} />
      </Card>

      <SectionHeader title="Legal" />
      <Card padded={false}>
        <ListItem icon="file-lock-outline" title="Privacy policy" onPress={() => setShow(show === 'policy' ? null : 'policy')} />
        {show === 'policy' ? <Text style={[font.small, { color: colors.textMuted, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }]}>{POLICY}</Text> : null}
        <Divider />
        <ListItem icon="file-document-outline" title="Terms & conditions" onPress={() => setShow(show === 'terms' ? null : 'terms')} />
        {show === 'terms' ? <Text style={[font.small, { color: colors.textMuted, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }]}>{TERMS}</Text> : null}
      </Card>

      {user ? (
        <>
          <SectionHeader title="Account" />
          <Button
            variant="danger"
            icon="account-remove-outline"
            title="Delete my account"
            onPress={() =>
              confirmAction(
                'Delete account permanently?',
                'Your profile, appointments, orders and medical records will be permanently deleted after a 7-day grace period. This cannot be undone.',
                'Delete',
                () => {
                  deleteAccount();
                  router.replace('/welcome');
                },
              )
            }
          />
        </>
      ) : null}
    </Screen>
  );
}
