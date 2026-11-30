import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Row } from '@/components/ui';
import { languages, useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, font, gradients, radius, spacing } from '@/theme';

const highlights = [
  { icon: 'video-outline', text: 'Online video, audio & chat consultations' },
  { icon: 'hospital-building', text: 'In-clinic appointments across cities' },
  { icon: 'leaf', text: 'Authentic Ayurvedic products, delivered' },
  { icon: 'shield-lock-outline', text: 'Private & confidential health records' },
];

export default function Welcome() {
  const t = useT();
  const { session, continueAsGuest, language, setLanguage } = useApp();
  if (session) return <Redirect href="/" />;

  return (
    <LinearGradient colors={gradients.hero} style={{ flex: 1 }}>
      <SafeAreaView style={styles.safe}>
        <Row style={{ justifyContent: 'flex-end' }} gap={6}>
          {languages.map((l) => (
            <Pressable key={l.code} onPress={() => setLanguage(l.code)} style={[styles.lang, language === l.code && styles.langActive]}>
              <Text style={[font.smallStrong, { color: language === l.code ? colors.primary : '#fff' }]}>{l.native}</Text>
            </Pressable>
          ))}
        </Row>

        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl }}>
          <View style={styles.logo}>
            <Icon name="leaf" size={40} color={colors.accent} />
          </View>
          <View style={{ gap: spacing.sm }}>
            <Text style={styles.brand}>URJA</Text>
            <Text style={[font.h1, { color: '#fff' }]}>{t('welcomeTitle')}</Text>
            <Text style={[font.body, { color: 'rgba(255,255,255,0.85)', lineHeight: 22 }]}>{t('welcomeBody')}</Text>
          </View>
          <View style={{ gap: spacing.md }}>
            {highlights.map((h) => (
              <Row key={h.icon} gap={spacing.md}>
                <View style={styles.bullet}>
                  <Icon name={h.icon} size={18} color={colors.accent} />
                </View>
                <Text style={[font.body, { color: '#fff', flex: 1 }]}>{h.text}</Text>
              </Row>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <Button title={t('getStarted')} variant="gold" onPress={() => router.push('/login')} />
          <Button
            title={t('browseAsGuest')}
            variant="onDark"
            onPress={() => continueAsGuest()}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.xl, gap: spacing.lg },
  lang: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  langActive: { backgroundColor: '#fff', borderColor: '#fff' },
  logo: { width: 76, height: 76, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  brand: { color: colors.accent, fontSize: 15, fontWeight: '800', letterSpacing: 6 },
  bullet: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
});
