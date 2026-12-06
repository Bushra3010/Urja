import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, EmptyState, Header, Icon, Row, Screen } from '@/components/ui';
import { helpTopics, helpVideos } from '@/data/helpVideos';
import { colors, font, radius, spacing } from '@/theme';

export default function HelpVideo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const v = helpVideos.find((x) => x.id === id);

  if (!v) {
    return (
      <Screen>
        <Header title="Help Videos" />
        <EmptyState icon="play-circle-outline" title="Video not found" action="All help videos" onAction={() => router.replace('/help-videos')} />
      </Screen>
    );
  }

  const related = helpVideos.filter((x) => x.topic === v.topic && x.id !== v.id);

  return (
    <Screen footer={<Button title={v.tryLabel} icon="arrow-right" onPress={() => router.push(v.tryHref as never)} />}>
      <Header title="Help Videos" />

      {/* Player area */}
      <Pressable
        style={styles.player}
        onPress={() => (v.videoUrl ? Linking.openURL(v.videoUrl) : undefined)}
        disabled={!v.videoUrl}
        accessibilityRole="button"
        accessibilityLabel={v.videoUrl ? `Play video: ${v.title}` : 'Video coming soon'}
      >
        <View style={styles.playBig}>
          <Icon name="play" size={34} color="#fff" />
        </View>
        {!v.videoUrl ? <Text style={[font.smallStrong, { color: '#fff' }]}>Video coming soon · follow the steps below</Text> : null}
      </Pressable>

      <View style={{ gap: 4 }}>
        <Text style={[font.tiny, { color: colors.primary }]}>{helpTopics.find((t) => t.id === v.topic)?.label.toUpperCase()}</Text>
        <Text style={font.h2}>{v.title}</Text>
        <Text style={[font.body, { color: colors.textMuted }]}>{v.summary}</Text>
      </View>

      <View style={styles.steps}>
        <Text style={font.h3}>Step by step</Text>
        {v.steps.map((s, i) => (
          <Row key={i} style={{ alignItems: 'flex-start' }} gap={spacing.md}>
            <View style={styles.num}>
              <Text style={[font.smallStrong, { color: '#fff' }]}>{i + 1}</Text>
            </View>
            <Text style={[font.body, { flex: 1, color: colors.text }]}>{s}</Text>
          </Row>
        ))}
      </View>

      {related.length ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={font.h3}>Related</Text>
          {related.map((r) => (
            <Pressable key={r.id} onPress={() => router.replace({ pathname: '/help-video/[id]', params: { id: r.id } })} style={styles.related} accessibilityRole="button">
              <Icon name="play-circle-outline" size={22} color={colors.primary} />
              <Text style={[font.bodyStrong, { flex: 1 }]}>{r.title}</Text>
              <Icon name="chevron-right" size={20} color={colors.textFaint} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  player: { height: 200, borderRadius: radius.lg, backgroundColor: '#123D22', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  playBig: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  steps: { gap: spacing.md, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  related: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
});
