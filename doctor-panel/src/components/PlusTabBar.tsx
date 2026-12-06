/**
 * Phone bottom bar from the style reference: icon-only tabs (active in yellow with a dot)
 * and a raised charcoal "+" in the middle that opens a sheet of quick actions.
 * On tablets/desktop the layout keeps the regular sidebar instead.
 */
import { router, Tabs } from 'expo-router';
import { useState } from 'react';
import type React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, ff, font, radius, spacing } from '@/theme';
import { Icon } from './ui';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

export type BarItem = { name: string; icon: string; iconActive: string; label: string };
export type QuickAction = { icon: string; title: string; subtitle?: string; href: Parameters<typeof router.push>[0]; tint: string; color: string };

/** `items` are four tabs; the "+" sits between the first two and the last two. */
export function PlusTabBar({ state, emitter, navigateToTab, items, actions, sheetTitle }: TabBarProps & { items: BarItem[]; actions: QuickAction[]; sheetTitle: string }) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const activeName = state.routes[state.index]?.name;

  const tab = (item: BarItem) => {
    const route = state.routes.find((r) => r.name === item.name);
    if (!route) return null;
    const focused = activeName === item.name;
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };
    return (
      <Pressable
        key={item.name}
        onPress={onPress}
        style={styles.item}
        accessibilityRole="tab"
        accessibilityLabel={item.label}
        accessibilityState={{ selected: focused }}
        hitSlop={4}
      >
        <Icon name={focused ? item.iconActive : item.icon} size={24} color={focused ? colors.primary : colors.textFaint} />
        <Text style={[styles.label, focused && { color: colors.primary }]} numberOfLines={1}>{item.label}</Text>
      </Pressable>
    );
  };

  const go = (a: QuickAction) => {
    setOpen(false);
    router.push(a.href);
  };

  return (
    <>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {items.slice(0, 2).map(tab)}
        <View style={styles.item}>
          <Pressable
            onPress={() => setOpen(true)}
            style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}
            accessibilityRole="button"
            accessibilityLabel={sheetTitle}
          >
            <Icon name="plus" size={32} color="#fff" />
          </Pressable>
        </View>
        {items.slice(2).map(tab)}
      </View>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close quick actions" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <View style={styles.grabber} />
          <Text style={[font.h3, { marginBottom: spacing.sm }]}>{sheetTitle}</Text>
          {actions.map((a) => (
            <Pressable key={a.title} onPress={() => go(a)} style={({ pressed }) => [styles.action, pressed && { backgroundColor: colors.surfaceMuted }]} accessibilityRole="button">
              <View style={[styles.actionIcon, { backgroundColor: a.tint }]}>
                <Icon name={a.icon} size={22} color={a.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={font.bodyStrong}>{a.title}</Text>
                {a.subtitle ? <Text style={[font.small, { color: colors.textMuted }]}>{a.subtitle}</Text> : null}
              </View>
              <Icon name="chevron-right" size={22} color={colors.textFaint} />
            </Pressable>
          ))}
          <Pressable onPress={() => setOpen(false)} style={styles.close} accessibilityRole="button">
            <Icon name="close" size={24} color="#fff" />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingTop: 10,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    boxShadow: '0 -6px 24px rgba(20, 22, 24, 0.07)',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 50 },
  label: { fontSize: 11, fontWeight: '600', fontFamily: ff('600'), color: colors.textMuted },
  fab: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderWidth: 5,
    borderColor: colors.surface,
    boxShadow: '0 4px 10px rgba(16, 24, 32, 0.18)',
  },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: 4,
    alignItems: 'stretch',
  },
  grabber: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: spacing.md },
  action: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: radius.md },
  actionIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  close: { alignSelf: 'center', width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
});
