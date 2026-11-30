import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatTime, fromMinutes, toMinutes } from '@urja/shared/format';
import { colors, font, radius, spacing } from '@/theme';
import { Icon } from './ui';

/** HH:mm picker that steps in 30-minute increments (works the same on web, iOS and Android). */
export function TimeField({ label, value, onChange, min = '06:00', max = '23:00' }: { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string }) {
  const step = (d: number) => {
    const n = Math.min(toMinutes(max), Math.max(toMinutes(min), toMinutes(value) + d));
    onChange(fromMinutes(n));
  };
  return (
    <View style={{ flex: 1, gap: spacing.xs }}>
      <Text style={[font.smallStrong, { color: colors.textMuted }]}>{label}</Text>
      <View style={styles.box}>
        <Pressable onPress={() => step(-30)} accessibilityLabel={`${label} earlier`} style={styles.btn} hitSlop={6}>
          <Icon name="minus" size={18} color={colors.primary} />
        </Pressable>
        <Text style={[font.bodyStrong, { flex: 1, textAlign: 'center' }]}>{formatTime(value)}</Text>
        <Pressable onPress={() => step(30)} accessibilityLabel={`${label} later`} style={styles.btn} hitSlop={6}>
          <Icon name="plus" size={18} color={colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface, minHeight: 48, paddingHorizontal: spacing.xs },
  btn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
