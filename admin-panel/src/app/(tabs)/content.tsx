import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { DataTable, PageHeader, Segmented } from '@/components/common';
import { Badge, Button, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font } from '@/theme';
import type { Article, HealthTip } from '@urja/shared/types';

type View = 'articles' | 'tips';

export default function Content() {
  const { articles, tips } = useAdmin();
  const params = useLocalSearchParams<{ view?: View }>();
  const view: View = params.view ?? 'articles';
  const kind = view === 'articles' ? 'article' : 'tip';
  return (
    <Screen>
      <PageHeader
        title="Content"
        subtitle="Awareness articles and daily Ayurvedic tips in the customer app."
        actions={<Button title={view === 'articles' ? 'New article' : 'New tip'} icon="plus" size="sm" onPress={() => router.push({ pathname: '/content/[id]', params: { id: 'new', kind } })} />}
      />
      <Segmented
        options={[
          { value: 'articles', label: 'Articles', count: articles.length },
          { value: 'tips', label: 'Health tips', count: tips.length },
        ]}
        value={view}
        onChange={(v) => router.setParams({ view: v })}
      />
      <Text style={[font.small, { color: colors.textMuted }]}>Medical content should be reviewed by one of URJA’s doctors before publishing.</Text>
      {view === 'articles' ? (
        <DataTable<Article>
          rows={articles}
          rowKey={(a) => a.id}
          onRowPress={(a) => router.push({ pathname: '/content/[id]', params: { id: a.id, kind: 'article' } })}
          columns={[
            { key: 't', title: 'Title', flex: 2, render: (a) => a.title },
            { key: 'topic', title: 'Topic', flex: 0.8, render: (a) => <Badge label={a.topic.toUpperCase()} tone="info" /> },
            { key: 'r', title: 'Read time', flex: 0.6, wideOnly: true, render: (a) => `${a.readMinutes} min` },
          ]}
        />
      ) : (
        <DataTable<HealthTip>
          rows={tips}
          rowKey={(t) => t.id}
          onRowPress={(t) => router.push({ pathname: '/content/[id]', params: { id: t.id, kind: 'tip' } })}
          columns={[
            { key: 't', title: 'Tip', flex: 1.4, render: (t) => t.title },
            { key: 'b', title: 'Text', flex: 2, wideOnly: true, render: (t) => t.body },
            { key: 'c', title: 'Category', flex: 0.8, render: (t) => <Badge label={t.category.toUpperCase()} tone="gold" /> },
          ]}
        />
      )}
    </Screen>
  );
}
