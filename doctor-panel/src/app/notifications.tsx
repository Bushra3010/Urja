import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { Card, EmptyState, Header, Icon, Row, Screen } from '@/components/ui';
import { useDoctor } from '@/store/DoctorStore';
import { colors, font } from '@/theme';
import { formatDateTime } from '@urja/shared/format';

const icon = { appointment: 'calendar-check', order: 'package-variant', payment: 'cash', offer: 'tag-outline', doctor: 'file-document-outline' } as const;

export default function Notifications() {
  const { notifications, markNotificationsRead } = useDoctor();
  const unreadIds = new Set(notifications.filter((n) => !n.read).map((n) => n.id));
  const hasUnread = unreadIds.size > 0;
  useEffect(() => {
    // Mark read after the list has shown which ones were new.
    if (!hasUnread) return;
    const t = setTimeout(markNotificationsRead, 1500);
    return () => clearTimeout(t);
  }, [hasUnread, markNotificationsRead]);

  return (
    <Screen>
      <Header title="Notifications" subtitle="Bookings, cancellations, reports & payouts" />
      {notifications.length ? (
        notifications.map((n) => (
          <Card key={n.id} style={unreadIds.has(n.id) ? { borderColor: colors.primary } : undefined}>
            <Row style={{ alignItems: 'flex-start' }}>
              <Icon name={icon[n.type]} size={22} color={colors.primary} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={font.bodyStrong}>{n.title}</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{n.body}</Text>
                <Text style={[font.tiny, { color: colors.textFaint }]}>{formatDateTime(n.at)}</Text>
              </View>
              {unreadIds.has(n.id) ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 6 }} /> : null}
            </Row>
          </Card>
        ))
      ) : (
        <EmptyState icon="bell-outline" title="No notifications" />
      )}
      <Text style={[font.small, { color: colors.textFaint }]}>Push, SMS and WhatsApp alerts are sent for new bookings and cancellations once the backend is connected.</Text>
    </Screen>
  );
}
