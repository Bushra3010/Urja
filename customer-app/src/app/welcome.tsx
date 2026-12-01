import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Row } from '@/components/ui';
import { brandImages } from '@/data/images';
import { languages, useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, ff, font, gradients, radius, spacing } from '@/theme';

export default function Welcome() {
  const t = useT();
  const { session, continueAsGuest, language, setLanguage } = useApp();
  if (session) return <Redirect href="/" />;

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <LinearGradient colors={['#F7F8F4', '#FFFFFF']} style={StyleSheet.absoluteFill} />
      {/* Leaf accents */}
      <View style={[styles.leaf, { top: -18, right: -14, transform: [{ rotate: '-30deg' }] }]}>
        <Icon name="leaf" size={110} color="#CFEBC4" />
      </View>
      <View style={[styles.leaf, { top: 170, left: -40, transform: [{ rotate: '40deg' }] }]}>
        <Icon name="leaf" size={80} color="#E1F2DA" />
      </View>

      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <Row style={{ justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingTop: spacing.sm }} gap={6}>
          {languages.map((l) => (
            <Pressable key={l.code} onPress={() => setLanguage(l.code)} style={[styles.lang, language === l.code && styles.langActive]}>
              <Text style={[font.smallStrong, { color: language === l.code ? '#fff' : colors.primary }]}>{l.native}</Text>
            </Pressable>
          ))}
        </Row>

        <View style={styles.brandBlock}>
          <Image source={brandImages.logo} style={styles.logo} resizeMode="contain" accessibilityLabel="Urja Ayurved Center" />
          <Text style={styles.tagline}>संपूर्ण आरोग्य... आनंदी जीवन...</Text>
        </View>

        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <View>
            <Image source={brandImages.couple} style={styles.couple} resizeMode="cover" />
            <LinearGradient colors={['#F9FAF6', 'rgba(249,250,246,0)']} style={styles.coupleFade} pointerEvents="none" />
          </View>
          <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.wave}>
            <SafeAreaView edges={['bottom']} style={{ gap: spacing.md }}>
              <View style={{ alignItems: 'center', gap: 2 }}>
                <Text style={styles.priority}>Your Health</Text>
                <Text style={styles.priority}>Our Priority</Text>
                <Text style={[font.small, { color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: 4 }]}>{t('welcomeTitle')}</Text>
              </View>
              <Button title={t('getStarted')} variant="orange" icon="arrow-right" onPress={() => router.push('/login')} />
              <Button title={t('browseAsGuest')} variant="onDark" onPress={() => continueAsGuest()} />
            </SafeAreaView>
          </LinearGradient>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  leaf: { position: 'absolute' },
  lang: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: '#E8EAE7', backgroundColor: 'rgba(255,255,255,0.8)' },
  langActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  brandBlock: { alignItems: 'center', paddingTop: spacing.lg, gap: spacing.sm },
  logo: { width: 260, height: 160 },
  tagline: { color: '#2C7A2E', fontSize: 16, fontWeight: '700', fontFamily: ff('700'), fontStyle: 'italic' },
  couple: { width: '100%', height: 250, marginBottom: -40 },
  coupleFade: { position: 'absolute', top: 0, left: 0, right: 0, height: 70 },
  wave: {
    borderTopLeftRadius: 220,
    borderTopRightRadius: 40,
    paddingTop: spacing.xxxl + spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  priority: { color: '#fff', fontSize: 24, fontWeight: '800', fontFamily: ff('800'), letterSpacing: -0.3, lineHeight: 28 },
});
