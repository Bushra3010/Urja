import { Pressable, Text, View } from 'react-native';

import { Card, Header, Icon, Notice, Row, Screen } from '@/components/ui';
import { languages, useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { colors, font, spacing } from '@/theme';

export default function Language() {
  const t = useT();
  const { language, setLanguage } = useApp();
  return (
    <Screen>
      <Header title={t('language')} />
      {languages.map((l) => {
        const selected = l.code === language;
        return (
          <Pressable key={l.code} onPress={() => setLanguage(l.code)}>
            <Card style={selected ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}>
              <Row>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={font.h3}>{l.native}</Text>
                  <Text style={[font.small, { color: colors.textMuted }]}>{l.label}</Text>
                </View>
                <Icon name={selected ? 'check-circle' : 'circle-outline'} size={24} color={selected ? colors.primary : colors.textFaint} />
              </Row>
            </Card>
          </Pressable>
        );
      })}
      <View style={{ marginTop: spacing.sm }}>
        <Notice text="Menus and buttons switch instantly. Doctor profiles and product details will be translated from the backend." />
      </View>
    </Screen>
  );
}
