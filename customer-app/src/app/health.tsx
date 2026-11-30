import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { showMessage } from '@/components/domain';
import { Card, Chip, Header, Icon, Row, Screen, SectionHeader } from '@/components/ui';
import { healthTips } from '@/data/catalog';
import { colors, font, radius, spacing } from '@/theme';
import type { HealthTip } from '@/types';

const cats: { id: HealthTip['category'] | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'daily', label: 'Daily tips' },
  { id: 'lifestyle', label: 'Ayurvedic lifestyle' },
  { id: 'diet', label: 'Diet & nutrition' },
  { id: 'yoga', label: 'Yoga & exercise' },
  { id: 'treatment', label: 'Treatments' },
  { id: 'doctor-advice', label: "Doctor's advice" },
];

const treatments = [
  { name: 'Panchakarma', body: 'Five-step detox and rejuvenation therapy for chronic and lifestyle conditions.' },
  { name: 'Abhyanga', body: 'Full-body warm herbal oil massage that calms Vata and improves circulation.' },
  { name: 'Shirodhara', body: 'Continuous stream of warm oil on the forehead for stress, insomnia and anxiety.' },
  { name: 'Kati Basti', body: 'Localised warm oil therapy for lower back pain and stiffness.' },
];

export default function Health() {
  const [cat, setCat] = useState<(typeof cats)[number]['id']>('all');
  const tips = healthTips.filter((t) => cat === 'all' || t.category === cat);
  const tipOfDay = healthTips[new Date().getDate() % healthTips.length];

  return (
    <Screen>
      <Header title="Health & wellness" />
      <Card style={{ backgroundColor: colors.primary, borderColor: colors.primary, gap: spacing.xs }}>
        <Text style={[font.tiny, { color: colors.accent }]}>TIP OF THE DAY</Text>
        <Text style={[font.h3, { color: '#fff' }]}>{tipOfDay.title}</Text>
        <Text style={[font.small, { color: 'rgba(255,255,255,0.85)' }]}>{tipOfDay.body}</Text>
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {cats.map((c) => <Chip key={c.id} label={c.label} selected={cat === c.id} onPress={() => setCat(c.id)} />)}
      </ScrollView>

      {tips.map((t) => (
        <Card key={t.id}>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={t.icon} size={22} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={font.bodyStrong}>{t.title}</Text>
              <Text style={[font.small, { color: colors.textMuted }]}>{t.body}</Text>
            </View>
          </Row>
        </Card>
      ))}

      <SectionHeader title="Ayurvedic treatments" />
      {treatments.map((t) => (
        <Card key={t.name} style={{ gap: 4 }}>
          <Text style={font.bodyStrong}>{t.name}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{t.body}</Text>
        </Card>
      ))}

      <SectionHeader title="Health awareness videos" />
      {['Morning Dinacharya routine', '10-minute Surya Namaskar', 'Eating right for your Dosha'].map((v) => (
        <Card key={v} onPress={() => showMessage(v, 'Videos will stream from the content library in the development phase.')}>
          <Row>
            <Icon name="play-circle" size={30} color={colors.primary} />
            <Text style={[font.bodyStrong, { flex: 1 }]}>{v}</Text>
          </Row>
        </Card>
      ))}

      <Card onPress={() => router.push('/doctors')}>
        <Row>
          <Icon name="doctor" size={24} color={colors.primary} />
          <Text style={[font.bodyStrong, { flex: 1 }]}>Need personalised advice? Consult a doctor</Text>
          <Icon name="chevron-right" size={22} color={colors.textMuted} />
        </Row>
      </Card>
    </Screen>
  );
}
