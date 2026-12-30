import { SectionRecapLink } from '@/components/life/section-recap-link';
import { Icon } from '@/components/life/icon';
import { RADIUS } from '@/components/life/radius';
import { useRouteCommand } from '@/components/life/route-command';
import { useGo } from '@/components/life/shell';
import { Card, Label, PageTitle, SectionTitle, T, useTheme } from '@/components/life/ui';
import { TRACKER_TEMPLATES } from '@/data/catalog';
import { trackerIcon } from '@/data/navigation';
import { useLife } from '@/data/store';
import type { Tracker } from '@/data/types';
import { uid } from '@/lib/format';
import { useCallback, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { TrackerEditor } from './trackers';
export default function Activities() {
  const { C, S } = useTheme();
  const { state, update, notify } = useLife();
  const go = useGo();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width / fontScale < 350;
  const [draft, setDraft] = useState<Tracker>();
  const activities = state.trackers.filter((t) => t.category === 'activity');
  const create = useCallback(
    () =>
      setDraft({
        id: uid(),
        name: '',
        description: '',
        icon: 'running',
        category: 'activity',
        fields: [{ id: 'minutes', name: 'Duration', type: 'number', unit: 'min' }],
      }),
    [],
  );
  useRouteCommand({ create });
  const templates = TRACKER_TEMPLATES.filter(
    (t) => t.category === 'activity' && !activities.some((a) => a.templateId === t.templateId),
  );
  return (
    <View style={S.stack}>
      <PageTitle
        title="Activities"
        subtitle="Move your way. Track what matters."
        headerAction={{ icon: 'plus', label: 'Add activity', onPress: create }}
      />
      <SectionRecapLink section="activities" label="Make an Activities card" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open Gym"
        onPress={() => go('/fitness')}
        style={({ pressed }) => ({
          backgroundColor: C.surface,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: RADIUS.card,
          padding: 20,
          gap: 22,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={S.between}>
          <View style={[S.row, { gap: 8 }]}>
            <View style={{ width: 5, height: 5, borderRadius: 0, backgroundColor: C.red }} />
            <T size={10} color={C.muted} weight="600" style={{ letterSpacing: 1.7 }}>
              STRENGTH STUDIO
            </T>
          </View>
          <Icon name="dumbbell" size={20} color={C.red} />
        </View>
        <View style={S.between}>
          <View style={{ gap: 4, flex: 1 }}>
            <T size={28} weight="700" color={C.ink}>
              Gym
            </T>
            <T size={12} color={C.muted}>
              Your muscles. Your movements.
            </T>
          </View>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: RADIUS.icon,
              backgroundColor: C.redSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="arrow-up-right" size={17} color={C.red} />
          </View>
        </View>
      </Pressable>
      {!!activities.length && (
        <View style={{ gap: 10 }}>
          <SectionTitle
            title="In your rotation"
            subtitle={`${activities.length} ${activities.length === 1 ? 'activity' : 'activities'} · built around you`}
          />
          <Card style={{ paddingVertical: 0 }}>
            {activities.map((t, i) => (
              <ActivityRow
                key={t.id}
                title={t.name}
                subtitle={`${state.entries.filter((e) => e.trackerId === t.id).length} sessions · ${t.fields.length} metrics`}
                icon={trackerIcon(t)}
                last={i === activities.length - 1}
                onPress={() => go(`/tracker/${encodeURIComponent(t.id)}`)}
              />
            ))}
          </Card>
        </View>
      )}
      {!!templates.length && (
        <View style={{ gap: 12 }}>
          <View style={S.between}>
            <View style={{ gap: 4 }}>
              <Label>Explore movement</Label>
              <T size={20} weight="700">
                Find your next thing.
              </T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {templates.map((t) => (
              <Pressable
                key={t.name}
                accessibilityRole="button"
                accessibilityLabel={`Add ${t.name}`}
                onPress={() => {
                  const tracker = { ...t, id: uid(), fields: t.fields.map((f) => ({ ...f })) };
                  update((s) => ({ ...s, trackers: [...s.trackers, tracker] }));
                  go(`/tracker/${encodeURIComponent(tracker.id)}`);
                  notify(`${tracker.name} added. Edit its fields any time.`);
                }}
                style={({ pressed }) => [
                  S.card,
                  {
                    flexBasis: singleColumn ? '100%' : '47%',
                    flexGrow: 1,
                    padding: 14,
                    gap: 15,
                    backgroundColor: pressed ? C.redSoft : C.surface,
                  },
                ]}
              >
                <View style={S.between}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: RADIUS.icon,
                      backgroundColor: C.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name={t.icon} color={C.red} size={19} />
                  </View>
                  <Icon name="plus" size={15} color={C.muted} />
                </View>
                <View style={{ gap: 3 }}>
                  <T size={14} weight="600">
                    {t.name}
                  </T>
                  <T size={11} color={C.muted}>
                    {t.fields.length} editable metrics
                  </T>
                </View>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create your own activity"
              onPress={create}
              style={[
                S.card,
                {
                  flexBasis: singleColumn ? '100%' : '47%',
                  flexGrow: 1,
                  padding: 14,
                  gap: 15,
                  backgroundColor: 'transparent',
                  borderStyle: 'dashed',
                },
              ]}
            >
              <View
                style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="plus" color={C.muted} size={19} />
              </View>
              <View style={{ gap: 3 }}>
                <T size={14} weight="600">
                  Your own activity
                </T>
                <T size={11} color={C.muted}>
                  Anything you do
                </T>
              </View>
            </Pressable>
          </View>
        </View>
      )}
      <TrackerEditor
        visible={!!draft}
        tracker={draft}
        onClose={() => setDraft(undefined)}
        onSave={(t) => {
          update((s) => ({ ...s, trackers: [...s.trackers, t] }));
          setDraft(undefined);
          notify(`${t.name} added`);
          go(`/tracker/${encodeURIComponent(t.id)}`);
        }}
      />
    </View>
  );
}
function ActivityRow({
  title,
  subtitle,
  icon,
  last,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: string;
  last?: boolean;
  onPress: () => void;
}) {
  const { C, S } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${title}`}
      style={({ pressed }) => [
        S.row,
        {
          gap: 12,
          paddingVertical: 17,
          borderBottomWidth: last ? 0 : 1,
          borderColor: C.line,
          opacity: pressed ? 0.6 : 1,
        },
      ]}
    >
      <View
        style={{
          width: 32,
          height: 32,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: C.bg,
          borderRadius: RADIUS.icon,
        }}
      >
        <Icon name={icon} color={C.red} size={19} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <T size={15} weight="600">
          {title}
        </T>
        <T size={12} color={C.muted} lines={2}>
          {subtitle}
        </T>
      </View>
      <Icon name="chevron-right" color={C.muted} size={16} />
    </Pressable>
  );
}
