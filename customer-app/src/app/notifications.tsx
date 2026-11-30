import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { Card, Divider, EmptyState, Header, Icon, ListItem, Row, Screen, SectionHeader } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, font } from '@/theme';
import type { AppNotification } from '@/types';
import { formatDateTime } from '@/utils/format';

const icons: Record<AppNotification['type'], string> = {
  appointment: 'calendar-check',
  order: 'package-variant',
  payment: 'credit-card-outline',
  offer: 'ticket-percent-outline',
  doctor: 'doctor',
};

export default function Notifications() {
  const t = useT();
  const { notifications, markNotificationsRead, consents, setConsents } = useApp();
  const [prefs, setPrefs] = useState({ appointments: true, orders: true, offers: true, push: true });

  useEffect(() => {
    const id = setTimeout(markNotificationsRead, 1500);
    return () => clearTimeout(id);
  }, [markNotificationsRead]);

  return (
    <Screen>
      <Header title={t('notifications')} />
      {notifications.length ? (
        notifications.map((n) => (
          <Card key={n.id} style={!n.read ? { borderColor: colors.accent } : undefined}>
            <Row style={{ alignItems: 'flex-start' }}>
              <Icon name={icons[n.type]} size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong}>{n.title}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{n.body}</Text>
                <Text style={[font.tiny, { color: colors.textFaint, marginTop: 4 }]}>{formatDateTime(n.at)}</Text>
              </View>
              {!n.read ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} /> : null}
            </Row>
          </Card>
        ))
      ) : (
        <EmptyState icon="bell-sleep-outline" title="You’re all caught up" />
      )}

      <SectionHeader title="Notification settings" />
      <Card padded={false}>
        <ListItem icon="calendar-clock" title="Appointment confirmations & reminders" right={<Switch value={prefs.appointments} onValueChange={(v) => setPrefs({ ...prefs, appointments: v })} trackColor={{ true: colors.primary }} />} />
        <Divider />
        <ListItem icon="truck-delivery-outline" title="Order, dispatch & delivery updates" right={<Switch value={prefs.orders} onValueChange={(v) => setPrefs({ ...prefs, orders: v })} trackColor={{ true: colors.primary }} />} />
        <Divider />
        <ListItem icon="doctor" title="Doctor availability updates" right={<Switch value={prefs.push} onValueChange={(v) => setPrefs({ ...prefs, push: v })} trackColor={{ true: colors.primary }} />} />
        <Divider />
        <ListItem icon="ticket-percent-outline" title="Special offers" right={<Switch value={consents.marketing} onValueChange={(v) => setConsents({ marketing: v })} trackColor={{ true: colors.primary }} />} />
        <Divider />
        <ListItem icon="whatsapp" title="WhatsApp notifications" right={<Switch value={consents.whatsapp} onValueChange={(v) => setConsents({ whatsapp: v })} trackColor={{ true: colors.primary }} />} />
      </Card>
    </Screen>
  );
}
