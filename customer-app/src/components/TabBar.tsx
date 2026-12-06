/**
 * Bottom bar from the style reference: icon-only tabs, active tab in yellow with a dot,
 * and a raised charcoal "+" in the middle that starts a new booking.
 */
import { router, Tabs } from 'expo-router';
import type React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, ff } from '@/theme';
import { Icon } from './ui';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Tabs shown in the bar, in order. The "+" sits between the first two and the last two. */
const ITEMS: { name: string; icon: string; iconActive: string; label: string }[] = [
  { name: 'index', icon: 'home-outline', iconActive: 'home', label: 'Home' },
  { name: 'doctors', icon: 'stethoscope', iconActive: 'stethoscope', label: 'Consult' },
  { name: 'shop', icon: 'shopping-outline', iconActive: 'shopping', label: 'Products' },
  { name: 'profile', icon: 'account-outline', iconActive: 'account', label: 'Profile' },
];

/** The "+" opens booking with the lead doctor preselected; the doctor can be changed there. */
const NEW_BOOKING = { pathname: '/book/[doctorId]', params: { doctorId: 'd1', mode: 'online' } } as const;

export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const activeName = state.routes[state.index]?.name;

  const tab = (item: (typeof ITEMS)[number]) => {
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

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {ITEMS.slice(0, 2).map(tab)}
      <View style={styles.item}>
        <Pressable
          onPress={() => router.push(NEW_BOOKING)}
          style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}
          accessibilityRole="button"
          accessibilityLabel="Book a new appointment"
        >
          <Icon name="plus" size={32} color="#fff" />
        </Pressable>
      </View>
      {ITEMS.slice(2).map(tab)}
    </View>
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
});
