import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { Badge, Button, EmptyState, Header, Notice, Screen } from '@/components/ui';
import { articles } from '@/data/catalog';
import { colors, font } from '@/theme';

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = articles.find((x) => x.id === id);
  if (!a) {
    return (
      <Screen>
        <Header title="Article" />
        <EmptyState icon="file-question-outline" title="Article not found" />
      </Screen>
    );
  }
  return (
    <Screen>
      <Header title="Health article" />
      <Badge label={`${a.topic.toUpperCase()} · ${a.readMinutes} MIN READ`} tone="neutral" />
      <Text style={font.h1}>{a.title}</Text>
      <Text style={[font.body, { color: colors.textMuted, fontStyle: 'italic' }]}>{a.summary}</Text>
      <Text style={[font.body, { lineHeight: 24 }]}>{a.body}</Text>
      <Notice text="This article is for education only and is not a substitute for medical advice." />
      <Button icon="doctor" title="Talk to a doctor privately" onPress={() => router.push({ pathname: '/doctors', params: { mode: 'online' } })} />
    </Screen>
  );
}
