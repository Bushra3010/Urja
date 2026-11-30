/** Editor for articles, health tips and home banners (kind=article|tip|banner). */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { confirmAction, goBack } from '@/components/common';
import { Button, Card, Chip, EmptyState, Header, Input, Notice, Row, Screen } from '@/components/ui';
import { useAdmin } from '@/store/AdminStore';
import { colors, font, radius, spacing } from '@/theme';
import { newId } from '@urja/shared/format';
import type { Article, HealthTip } from '@urja/shared/types';

type Kind = 'article' | 'tip' | 'banner';
type Draft = { title: string; body: string; extra: string; tag: string; minutes: string };

const TOPICS: Article['topic'][] = ['general', 'male', 'female', 'awareness'];
const TIP_CATS: HealthTip['category'][] = ['daily', 'lifestyle', 'diet', 'yoga', 'treatment', 'doctor-advice'];
const TINTS = ['#1F5A43', '#C8902E', '#7A4E1D', '#2B6CB0', '#8E3B5A'];
const TIP_ICON: Record<HealthTip['category'], string> = { daily: 'cup-water', lifestyle: 'weather-night', diet: 'food-apple', yoga: 'meditation', treatment: 'oil', 'doctor-advice': 'stethoscope' };

export default function ContentEdit() {
  const { id, kind = 'article' } = useLocalSearchParams<{ id: string; kind?: Kind }>();
  const s = useAdmin();
  const isNew = id === 'new';
  const article = kind === 'article' ? s.articles.find((a) => a.id === id) : undefined;
  const tip = kind === 'tip' ? s.tips.find((t) => t.id === id) : undefined;
  const banner = kind === 'banner' ? s.offers.find((o) => o.id === id) : undefined;
  const found = isNew || article || tip || banner;

  const [d, setD] = useState<Draft>(() => ({
    title: article?.title ?? tip?.title ?? banner?.title ?? '',
    body: article?.body ?? tip?.body ?? banner?.subtitle ?? '',
    extra: article?.summary ?? banner?.code ?? '',
    tag: article?.topic ?? tip?.category ?? banner?.tint ?? (kind === 'article' ? 'general' : kind === 'tip' ? 'daily' : TINTS[0]),
    minutes: String(article?.readMinutes ?? 3),
  }));
  const [error, setError] = useState('');

  if (!found) {
    return (
      <Screen>
        <Header title="Content" />
        <EmptyState icon="file-question-outline" title="Not found" action="Back" onAction={() => router.replace('/content')} />
      </Screen>
    );
  }

  const label = kind === 'article' ? 'article' : kind === 'tip' ? 'health tip' : 'banner';
  const back = kind === 'banner' ? '/marketing' : '/content';
  const leave = () => router.replace(kind === 'banner' ? { pathname: '/marketing', params: { view: 'banners' } } : { pathname: '/content', params: { view: kind === 'tip' ? 'tips' : 'articles' } });

  const save = () => {
    if (d.title.trim().length < 4) return setError('Enter a title.');
    if (d.body.trim().length < 10) return setError(kind === 'banner' ? 'Enter a subtitle.' : 'Enter the text.');
    const code = d.extra.trim().toUpperCase();
    if (kind === 'banner' && code && !s.coupons.some((c) => c.code === code)) return setError(`There's no coupon ${code}. Create it in Marketing → Coupons first, or leave the code empty.`);
    const newKey = isNew ? newId(kind === 'article' ? 'a' : kind === 'tip' ? 't' : 'o') : id;
    if (kind === 'article') s.saveArticle({ id: newKey, title: d.title.trim(), summary: d.extra.trim() || d.body.trim().slice(0, 90), body: d.body.trim(), topic: d.tag as Article['topic'], readMinutes: Number(d.minutes) || 3 });
    if (kind === 'tip') s.saveTip({ id: newKey, title: d.title.trim(), body: d.body.trim(), category: d.tag as HealthTip['category'], icon: TIP_ICON[d.tag as HealthTip['category']] ?? 'leaf' });
    if (kind === 'banner') s.saveOffer({ id: newKey, title: d.title.trim(), subtitle: d.body.trim(), code: code || undefined, tint: d.tag });
    leave();
  };

  const remove = () =>
    confirmAction(`Remove this ${label}?`, 'It disappears from the customer app straight away.', 'Remove', () => {
      if (kind === 'article') s.deleteArticle(id);
      if (kind === 'tip') s.deleteTip(id);
      if (kind === 'banner') s.deleteOffer(id);
      leave();
    }, true);

  return (
    <Screen>
      <Header title={isNew ? `New ${label}` : d.title} subtitle={label[0].toUpperCase() + label.slice(1)} />
      <Card style={{ gap: spacing.md, maxWidth: 760 }}>
        <Input label="Title" value={d.title} onChangeText={(v) => setD({ ...d, title: v })} maxLength={kind === 'banner' ? 40 : 90} />
        {kind === 'article' ? <Input label="Summary (list preview)" value={d.extra} onChangeText={(v) => setD({ ...d, extra: v })} maxLength={120} /> : null}
        <Input label={kind === 'banner' ? 'Subtitle' : 'Text'} value={d.body} onChangeText={(v) => setD({ ...d, body: v })} multiline maxLength={kind === 'banner' ? 60 : 4000} />
        {kind === 'article' ? (
          <>
            <Text style={[font.smallStrong, { color: colors.textMuted }]}>Topic</Text>
            <Row style={{ flexWrap: 'wrap' }}>
              {TOPICS.map((t) => (
                <Chip key={t} label={t} selected={d.tag === t} onPress={() => setD({ ...d, tag: t })} />
              ))}
            </Row>
            <Input label="Read time (minutes)" value={d.minutes} onChangeText={(v) => setD({ ...d, minutes: v.replace(/\D/g, '') })} keyboardType="number-pad" maxLength={2} />
          </>
        ) : null}
        {kind === 'tip' ? (
          <>
            <Text style={[font.smallStrong, { color: colors.textMuted }]}>Category</Text>
            <Row style={{ flexWrap: 'wrap' }}>
              {TIP_CATS.map((t) => (
                <Chip key={t} label={t} selected={d.tag === t} onPress={() => setD({ ...d, tag: t })} />
              ))}
            </Row>
          </>
        ) : null}
        {kind === 'banner' ? (
          <>
            <Input label="Coupon code (optional)" value={d.extra} onChangeText={(v) => setD({ ...d, extra: v.toUpperCase() })} autoCapitalize="characters" placeholder="URJA10" />
            <Text style={[font.smallStrong, { color: colors.textMuted }]}>Colour</Text>
            <Row>
              {TINTS.map((t) => (
                <Chip key={t} label={d.tag === t ? '✓' : ' '} selected={d.tag === t} onPress={() => setD({ ...d, tag: t })} style={{ backgroundColor: t, borderColor: d.tag === t ? colors.text : t, minWidth: 40 }} />
              ))}
            </Row>
            <View style={{ backgroundColor: d.tag, borderRadius: radius.lg, padding: spacing.lg, gap: 4, maxWidth: 360 }}>
              <Text style={[font.h3, { color: '#fff' }]}>{d.title || 'Banner title'}</Text>
              <Text style={[font.small, { color: 'rgba(255,255,255,0.9)' }]}>{d.body || 'Subtitle'}</Text>
            </View>
          </>
        ) : null}
        {error ? <Notice tone="danger" icon="alert-circle-outline" text={error} /> : null}
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          {!isNew ? <Button title="Remove" variant="danger" size="sm" icon="trash-can-outline" onPress={remove} /> : <View />}
          <Row>
            <Button title="Cancel" variant="ghost" onPress={() => goBack(back)} />
            <Button title={isNew ? 'Publish' : 'Save'} onPress={save} />
          </Row>
        </Row>
      </Card>
    </Screen>
  );
}
