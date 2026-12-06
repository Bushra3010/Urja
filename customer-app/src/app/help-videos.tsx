import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip, Header, Icon, Screen } from '@/components/ui';
import { helpTopics, helpVideos, type HelpTopic } from '@/data/helpVideos';
import { colors, font, radius, spacing } from '@/theme';

export default function HelpVideos() {
  const [topic, setTopic] = useState<HelpTopic | undefined>();
  const list = helpVideos.filter((v) => !topic || v.topic === topic);

  return (
    <Screen>
      <Header title="Help Videos" subtitle="Short guides to using the URJA app" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label="All" selected={!topic} onPress={() => setTopic(undefined)} />
        {helpTopics.map((t) => (
          <Chip key={t.id} label={t.label} selected={topic === t.id} onPress={() => setTopic(t.id)} />
        ))}
      </ScrollView>

      {list.map((v) => (
        <Pressable
          key={v.id}
          onPress={() => router.push({ pathname: '/help-video/[id]', params: { id: v.id } })}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
          accessibilityRole="button"
          accessibilityLabel={v.title}
        >
          <View style={styles.thumb}>
            <Icon name={v.icon} size={30} color={colors.primary} />
            <View style={styles.play}>
              <Icon name="play" size={14} color="#fff" />
            </View>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={font.bodyStrong} numberOfLines={2}>{v.title}</Text>
            <Text style={[font.small, { color: colors.textMuted }]} numberOfLines={2}>{v.summary}</Text>
            <Text style={[font.tiny, { color: colors.primary }]}>{helpTopics.find((t) => t.id === v.topic)?.label.toUpperCase()}</Text>
          </View>
          <Icon name="chevron-right" size={20} color={colors.textFaint} />
        </Pressable>
      ))}

      <Pressable onPress={() => router.push('/support')} style={styles.help} accessibilityRole="button">
        <Icon name="lifebuoy" size={22} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={font.bodyStrong}>Still need help?</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>Call, WhatsApp or raise a ticket with our team</Text>
        </View>
        <Icon name="chevron-right" size={20} color={colors.textFaint} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  thumb: { width: 88, height: 64, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', right: 6, bottom: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  help: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.primaryLight },
});
