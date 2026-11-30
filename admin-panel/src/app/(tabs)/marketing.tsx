import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { couponText } from '@/components/admin';
import { DataTable, PageHeader, Segmented } from '@/components/common';
import { Badge, Button, Card, Row, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, radius, spacing } from '@/theme';
import { formatDate, formatDateTime, toISODate } from '@urja/shared/format';
import type { Broadcast, Coupon } from '@urja/shared/types';

type View_ = 'coupons' | 'banners' | 'broadcasts';

export default function Marketing() {
  const s = useAdmin();
  const params = useLocalSearchParams<{ view?: View_ }>();
  const view: View_ = params.view ?? 'coupons';
  const [today] = useState(() => toISODate(new Date()));
  const live = (c: Coupon) => c.active !== false && (!c.validTill || c.validTill >= today);
  const audience = (b: Broadcast) => (b.audience === 'all_customers' ? 'All customers' : b.audience === 'doctors' ? 'All doctors' : `Customers in ${s.cities.find((c) => c.id === b.cityId)?.name}`);

  return (
    <Screen>
      <PageHeader
        title="Marketing"
        subtitle="Coupons, home-screen banners and push notifications."
        actions={
          view === 'coupons' ? (
            <Button title="New coupon" icon="plus" size="sm" onPress={() => router.push('/coupon/new')} />
          ) : view === 'banners' ? (
            <Button title="New banner" icon="plus" size="sm" onPress={() => router.push({ pathname: '/content/[id]', params: { id: 'new', kind: 'banner' } })} />
          ) : (
            <Button title="New notification" icon="send" size="sm" onPress={() => router.push('/broadcast')} />
          )
        }
      />
      <Segmented
        options={[
          { value: 'coupons', label: 'Coupons', count: s.coupons.filter(live).length },
          { value: 'banners', label: 'Banners', count: s.offers.length },
          { value: 'broadcasts', label: 'Notifications' },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />

      {view === 'coupons' ? (
        <DataTable<Coupon>
          rows={s.coupons}
          rowKey={(c) => c.code}
          onRowPress={(c) => router.push(`/coupon/${c.code}`)}
          columns={[
            { key: 'code', title: 'Code', flex: 0.9, render: (c) => c.code },
            { key: 'what', title: 'Offer', flex: 1.8, render: (c) => couponText(c) },
            { key: 'till', title: 'Valid till', flex: 0.9, wideOnly: true, render: (c) => (c.validTill ? formatDate(c.validTill) : 'No end date') },
            { key: 'used', title: 'Used', flex: 0.5, align: 'right', render: (c) => String(c.usedCount ?? 0) },
            {
              key: 'st',
              title: 'Status',
              flex: 0.8,
              render: (c) => <Badge label={live(c) ? 'LIVE' : c.active === false ? 'PAUSED' : 'EXPIRED'} tone={live(c) ? 'success' : 'neutral'} />,
            },
          ]}
        />
      ) : null}

      {view === 'banners' ? (
        <View style={{ gap: spacing.md }}>
          <Text style={[font.small, { color: colors.textMuted }]}>Banners rotate on the customer app’s home screen, in this order.</Text>
          {s.offers.map((o) => (
            <Card key={o.id} onPress={() => router.push({ pathname: '/content/[id]', params: { id: o.id, kind: 'banner' } })} padded={false}>
              <Row gap={spacing.md} style={{ padding: spacing.md }}>
                <View style={{ width: 120, height: 64, borderRadius: radius.md, backgroundColor: o.tint, padding: spacing.sm, justifyContent: 'center' }}>
                  <Text style={[font.smallStrong, { color: '#fff' }]} numberOfLines={2}>{o.title}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={font.bodyStrong}>{o.title}</Text>
                  <Text style={[font.small, { color: colors.textMuted }]}>{o.subtitle}</Text>
                  {o.code ? <Badge label={o.code} tone={s.coupons.find((c) => c.code === o.code && live(c)) ? 'success' : 'danger'} /> : null}
                </View>
              </Row>
            </Card>
          ))}
        </View>
      ) : null}

      {view === 'broadcasts' ? (
        <DataTable<Broadcast>
          rows={s.broadcasts}
          rowKey={(b) => b.id}
          empty="No notifications sent yet."
          columns={[
            { key: 't', title: 'Notification', flex: 2, render: (b) => <View><Text style={font.bodyStrong}>{b.title}</Text><Text style={[font.small, { color: colors.textMuted }]}>{b.body}</Text></View> },
            { key: 'a', title: 'Audience', flex: 1.1, render: (b) => audience(b) },
            { key: 'n', title: 'Sent to', flex: 0.6, align: 'right', render: (b) => String(b.recipients) },
            { key: 'at', title: 'Sent', flex: 1, render: (b) => formatDateTime(b.sentAt) },
          ]}
        />
      ) : null}
    </Screen>
  );
}
