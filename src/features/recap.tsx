import React, { useMemo, useRef, useState } from 'react';
import { Pressable, Switch, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SvgXml } from 'react-native-svg';
import { useLife, useNow } from '@/data/store';
import { usePrivacy } from '@/components/life/privacy';
import { privateState } from '@/data/privacy';
import {
  recapCard,
  momentCard,
  sectionEntries,
  recapSections,
  recapYears,
  type RecapRange,
  type RecapSection,
} from '@/data/recap';
import { recapSvg, type CardFormat, type CardTheme } from '@/lib/recap-art';
import { shareCard } from '@/services/share-card';
import { SectionTabs } from '@/components/life/section-tabs';
import {
  Button,
  Card,
  Chip,
  Empty,
  Field,
  IconButton,
  PageTitle,
  T,
  useTheme,
} from '@/components/life/ui';
export default function Recap() {
  const params = useLocalSearchParams<{ entry?: string; section?: string; year?: string }>();
  const entry = typeof params.entry === 'string' ? params.entry : undefined;
  const section = typeof params.section === 'string' ? params.section : undefined;
  const year = typeof params.year === 'string' ? Number(params.year) : undefined;
  return (
    <RecapContent
      key={`${entry || ''}:${section || ''}:${year || ''}`}
      entry={entry}
      initialSection={section}
      initialYear={year}
    />
  );
}
function RecapContent({
  entry,
  initialSection,
  initialYear,
}: {
  entry?: string;
  initialSection?: string;
  initialYear?: number;
}) {
  const { C, S } = useTheme();
  const { state } = useLife();
  const now = useNow(false);
  const { locks } = usePrivacy();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState(entry ? 'A moment' : 'Recap');
  const [range, setRange] = useState<RecapRange>('Year');
  const sections = recapSections(state);
  const [section, setSection] = useState<RecapSection>(
    () => sections.find((s) => s.value === initialSection)?.value || 'all',
  );
  const [year, setYear] = useState(initialYear || Number(new Date().getFullYear()));
  const [format, setFormat] = useState<CardFormat>('Story');
  const [theme, setTheme] = useState<CardTheme>('Signal');
  const [metrics, setMetrics] = useState(true);
  const [selectedId, setSelectedId] = useState(entry || '');
  const [limit, setLimit] = useState(12);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [caption, setCaption] = useState('');
  const [hiddenMetrics, setHiddenMetrics] = useState<Record<string, string[]>>({});
  const preview = useRef<React.ComponentRef<typeof View>>(null);
  const publicState = useMemo(() => privateState(state, locks), [state, locks]);
  const entries = useMemo(
    () => sectionEntries(publicState, section, now),
    [publicState, section, now],
  );
  const years = useMemo(() => recapYears(publicState, now), [publicState, now]);
  const selectedYear = years.includes(year) ? year : years[0];
  const yearIndex = years.indexOf(selectedYear);
  const locked = locks.includes(sections.find((s) => s.value === section)?.lock || '');
  const selected = entries.find((item) => item.id === selectedId);
  const card = useMemo(
    () =>
      mode === 'A moment' && selected
        ? momentCard(selected, publicState)
        : recapCard(publicState, range, now, { section, year: selectedYear }),
    [mode, selected, publicState, range, now, section, selectedYear],
  );
  const metricKey = mode === 'A moment' ? selected?.id || 'moment' : section;
  const omitted = hiddenMetrics[metricKey] || [];
  const svg = recapSvg(card, theme, format, metrics, {
    name,
    headline,
    caption,
    metricLabels: card.metrics.filter((m) => !omitted.includes(m.label)).map((m) => m.label),
  });
  const canShare = !locked && (mode === 'A moment' ? !!selected : !card.empty);
  const previewWidth = Math.min(400, width - 40);
  const height = format === 'Story' ? 1920 : 1350;
  const share = async () => {
    if (busy || !canShare) return;
    setBusy(true);
    setError('');
    try {
      await shareCard(preview, svg, height);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not share this card.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={S.stack}>
      <PageTitle title="Your story" subtitle="A little proof you showed up." />
      <View style={{ gap: 10 }}>
        <T size={13} weight="600">
          Choose your story
        </T>
        <View style={S.wrap}>
          {sections.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              selected={section === item.value}
              onPress={() => {
                setSection(item.value);
                setSelectedId('');
                setLimit(12);
                if (item.value === 'habits' || item.value === 'calendar') setMode('Recap');
              }}
            />
          ))}
        </View>
      </View>
      <SectionTabs
        options={['habits', 'calendar'].includes(section) ? ['Recap'] : ['Recap', 'A moment']}
        value={mode}
        onChange={setMode}
      />
      {mode === 'Recap' ? (
        <View style={S.wrap}>
          {(['Week', 'Month', 'Year'] as const).map((value) => (
            <Chip
              key={value}
              label={value === 'Year' ? 'Year' : `Last ${value === 'Week' ? '7' : '30'} days`}
              selected={range === value}
              onPress={() => setRange(value)}
            />
          ))}
          {range === 'Year' && (
            <View style={S.row}>
              <IconButton
                name="chevron-left"
                label="Previous recorded year"
                disabled={yearIndex >= years.length - 1}
                onPress={() => setYear(years[yearIndex + 1])}
              />
              <T weight="600">
                {selectedYear}
                {selectedYear === Number(new Date().getFullYear()) ? ' · so far' : ''}
              </T>
              <IconButton
                name="chevron-right"
                label="Next recorded year"
                disabled={yearIndex <= 0}
                onPress={() => setYear(years[yearIndex - 1])}
              />
            </View>
          )}
        </View>
      ) : (
        <Card style={{ gap: 10 }}>
          <T weight="600">Choose a moment</T>
          {entries.length ? (
            entries.slice(0, limit).map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedId === item.id }}
                onPress={() => setSelectedId(item.id)}
                style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line, gap: 4 }}
              >
                <T weight="600" color={selectedId === item.id ? C.red : C.ink}>
                  {item.title}
                </T>
                <T size={12} color={C.muted}>
                  {new Date(item.at).toLocaleDateString()} · {item.kind}
                </T>
              </Pressable>
            ))
          ) : (
            <Empty
              title="Your first moment is ahead."
              description="Log an activity, workout, or game to make a card."
            />
          )}
          {entries.length > limit && (
            <Button variant="ghost" onPress={() => setLimit(limit + 12)}>
              Show more moments
            </Button>
          )}
        </Card>
      )}
      {locked && (
        <T size={13} color={C.muted}>
          This section is private. Its records stay out of share cards, even when unlocked in the
          app.
        </T>
      )}
      <View
        style={{ flexDirection: width >= 900 ? 'row' : 'column', gap: 24, alignItems: 'center' }}
      >
        <View
          ref={preview}
          collapsable={false}
          accessibilityLabel={`${card.eyebrow}. ${card.hero} ${card.unit}. ${card.period}`}
          style={{
            width: previewWidth,
            height: (previewWidth * height) / 1080,
            overflow: 'hidden',
            backgroundColor: '#151518',
          }}
        >
          <SvgXml xml={svg} width="100%" height="100%" />
        </View>
        <View style={{ width: '100%', maxWidth: 400, gap: 20, flexShrink: 1 }}>
          <View style={{ gap: 8 }}>
            <T weight="600">Make it yours</T>
            <View style={S.wrap}>
              {(['Signal', 'Midnight', 'Paper'] as const).map((value) => (
                <Chip
                  key={value}
                  label={value}
                  selected={theme === value}
                  onPress={() => setTheme(value)}
                />
              ))}
            </View>
          </View>
          <View style={S.wrap}>
            {(['Story', 'Post'] as const).map((value) => (
              <Chip
                key={value}
                label={value === 'Story' ? 'Story · 9:16' : 'Post · 4:5'}
                selected={format === value}
                onPress={() => setFormat(value)}
              />
            ))}
          </View>
          <View style={S.between}>
            <T>Show supporting stats</T>
            <Switch
              accessibilityLabel="Show supporting stats on share card"
              value={metrics}
              onValueChange={setMetrics}
              trackColor={{ true: C.red }}
            />
          </View>
          {metrics && !!card.metrics.length && (
            <View style={S.wrap}>
              {card.metrics.map((metric) => (
                <Chip
                  key={metric.label}
                  label={metric.label.toLowerCase()}
                  selected={!omitted.includes(metric.label)}
                  onPress={() =>
                    setHiddenMetrics((previous) => ({
                      ...previous,
                      [metricKey]: omitted.includes(metric.label)
                        ? omitted.filter((label) => label !== metric.label)
                        : [...omitted, metric.label],
                    }))
                  }
                />
              ))}
            </View>
          )}
          <Field
            label="Your name or handle (optional)"
            value={name}
            onChangeText={setName}
            maxLength={26}
            placeholder="e.g. @alex"
          />
          <Field
            label="Your headline (optional)"
            value={headline}
            onChangeText={setHeadline}
            maxLength={48}
            placeholder={card.headline.join(' ')}
          />
          <Field
            label="Your caption (optional)"
            value={caption}
            onChangeText={setCaption}
            maxLength={62}
            placeholder={card.caption}
          />
          {section === 'gym' && (
            <T size={12} color={C.muted}>
              Lifting volume is completed external kg × reps. Timed holds and unweighted bodyweight
              sets add no invented weight.
            </T>
          )}
          <T size={12} color={C.muted}>
            Only what you see on the card is exported. Money, private notes, and locked sections
            stay out. Review your moment title before sharing.
          </T>
          {!canShare && (
            <T size={13} color={C.muted}>
              {mode === 'A moment'
                ? 'Choose a moment to share.'
                : 'Log a moment or complete a habit to start your story.'}
            </T>
          )}
          <Button icon="upload" disabled={busy || !canShare} onPress={() => void share()}>
            {busy ? 'Preparing your card…' : 'Share image'}
          </Button>
          {!!error && (
            <T color={C.red} size={13}>
              {error}
            </T>
          )}
        </View>
      </View>
    </View>
  );
}
