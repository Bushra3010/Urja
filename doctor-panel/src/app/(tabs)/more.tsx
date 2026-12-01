import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { confirmAction } from '@/components/common';
import { Avatar, Badge, Card, Divider, ListItem, Rating, Row, Screen } from '@/components/ui';
import { languages, useT } from '@/i18n';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, ff, font, spacing } from '@/theme';
import { initials } from '@urja/shared/format';

export default function More() {
  const t = useT();
  const me = useMe();
  const { notifications, reviews, templates, language, changeRequests, signOut, signOutAndClear } = useDoctor();
  const unread = notifications.filter((n) => !n.read).length;
  const unreplied = reviews.filter((r) => !r.reply).length;
  const pending = changeRequests.filter((r) => r.status === 'pending').length;

  return (
    <Screen>
      <Card onPress={() => router.push('/profile')} style={{ gap: spacing.sm }}>
        <Row gap={spacing.md}>
          <Avatar label={initials(me.name)} size={60} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={font.h3}>{me.name}</Text>
            <Text style={[font.small, { color: colors.primary, fontWeight: '600', fontFamily: ff('600') }]}>{me.specialization}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>{me.qualification} · {me.experienceYears} yrs</Text>
            <Rating value={me.rating} count={me.reviewCount} />
          </View>
          {pending ? <Badge label="PENDING" tone="info" /> : null}
        </Row>
      </Card>

      <Card padded={false}>
        <ListItem icon="currency-inr" title={t('earnings')} subtitle="Consultation income & payouts" onPress={() => router.push('/earnings')} />
        <Divider />
        <ListItem icon="star-outline" title={t('reviews')} subtitle={unreplied ? `${unreplied} without a reply` : 'All replied'} onPress={() => router.push('/reviews')} />
        <Divider />
        <ListItem icon="bell-outline" title={t('notifications')} subtitle={unread ? `${unread} unread` : 'All caught up'} onPress={() => router.push('/notifications')} />
        <Divider />
        <ListItem icon="file-document-multiple-outline" title={t('templates')} subtitle={`${templates.length} saved`} onPress={() => router.push('/templates')} />
        <Divider />
        <ListItem icon="clock-outline" title={t('tabAvailability')} subtitle="Clinic timings and online hours" onPress={() => router.push('/availability')} />
        <Divider />
        <ListItem icon="calendar-remove-outline" title={t('leave')} onPress={() => router.push('/leave')} />
      </Card>

      <Card padded={false}>
        <ListItem icon="account-edit-outline" title={t('profile')} subtitle="Bio, languages, fees" onPress={() => router.push('/profile')} />
        <Divider />
        <ListItem icon="translate" title={t('language')} subtitle={languages.find((l) => l.code === language)?.native} onPress={() => router.push('/language')} />
        <Divider />
        <ListItem icon="shield-lock-outline" title={t('privacy')} subtitle="Who you accessed, and when" onPress={() => router.push('/privacy')} />
        <Divider />
        <ListItem icon="lifebuoy" title={t('support')} subtitle="Contact URJA Admin" onPress={() => router.push('/support')} />
      </Card>

      <Card padded={false}>
        <ListItem icon="logout" title={t('logout')} onPress={() => confirmAction(t('logout'), 'You can sign back in with OTP.', t('logout'), () => { signOut(); router.replace('/login'); })} />
        <Divider />
        <ListItem
          icon="cellphone-erase"
          title="Log out & remove data from this device"
          subtitle="Use on shared or lost devices"
          danger
          onPress={() =>
            confirmAction('Remove data from this device?', 'Patient data stored on this device will be deleted. Nothing is deleted from URJA servers.', 'Remove & log out', () => {
              signOutAndClear();
              router.replace('/login');
            }, true)
          }
        />
      </Card>
      <Text style={[font.small, { color: colors.textFaint, textAlign: 'center' }]}>URJA Doctor Panel · v1.0.0 (prototype)</Text>
    </Screen>
  );
}
