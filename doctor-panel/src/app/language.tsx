import { View } from 'react-native';

import { Card, Divider, Header, Icon, ListItem, Screen } from '@/components/ui';
import { languages, useT } from '@/i18n';
import { useDoctor } from '@/store/DoctorStore';
import { colors } from '@/theme';

export default function Language() {
  const t = useT();
  const { language, setLanguage } = useDoctor();
  return (
    <Screen>
      <Header title={t('language')} />
      <Card padded={false}>
        {languages.map((l, i) => (
          <View key={l.code}>
            {i ? <Divider /> : null}
            <ListItem title={l.native} subtitle={l.label} onPress={() => setLanguage(l.code)} right={language === l.code ? <Icon name="check-circle" size={22} color={colors.primary} /> : <View />} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}
