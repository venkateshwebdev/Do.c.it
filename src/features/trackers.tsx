import { SectionRecapLink } from '@/components/life/section-recap-link';
import { RADIUS } from '@/components/life/radius';
import { useRouteCommand } from '@/components/life/route-command';
import React, { useCallback, useState } from 'react';
import { View, Pressable, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useLife } from '@/data/store';
import { trackerEntry } from '@/data/activities';
import { removeTracker, trackerIcon } from '@/data/navigation';
import { TRACKER_TEMPLATES } from '@/data/catalog';
import type { Tracker, TrackerField } from '@/data/types';
import { uid } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  Chip,
  ConfirmButton,
  Empty,
  Field,
  IconButton,
  PageTitle,
  SectionTitle,
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { LogError, LogNumberField } from '@/components/life/log-fields';
import { useGo } from '@/components/life/shell';
import { Bars } from '@/components/life/charts';
export default function Trackers() {
  const { template } = useLocalSearchParams<{ template?: string }>();
  return <TrackersContent key={template || 'all'} initialTemplate={template} />;
}
function TrackersContent({ initialTemplate }: { initialTemplate?: string }) {
  const { C, S } = useTheme();
  const go = useGo();
  const { state, update, notify } = useLife();
  const [template, setTemplate] = useState<Tracker | undefined>(() => {
    const t = TRACKER_TEMPLATES.find((t) => t.name === initialTemplate);
    return t ? { ...t, id: uid() } : undefined;
  });
  const [show, setShow] = useState(!!template);
  const create = useCallback(() => {
    setTemplate(undefined);
    setShow(true);
  }, []);
  const addTemplate = (t: Omit<Tracker, 'id'>) => {
    setTemplate({ ...t, id: uid() });
    setShow(true);
  };
  useRouteCommand({
    create: () => {
      setTemplate(undefined);
      setShow(true);
    },
    template: (name) => {
      const t = TRACKER_TEMPLATES.find((t) => t.name === name);
      if (t) addTemplate(t);
    },
  });
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="YOUR LIFE, YOUR WAY"
        title="Trackers"
        subtitle="Custom fields for anything you want to track."
        headerAction={{ icon: 'plus', label: 'Create a tracker', onPress: create }}
      />
      <Button variant="secondary" icon="sparkles" onPress={() => go('/assistant')}>
        Create with copilot
      </Button>
      <SectionTitle
        title="Made for your life"
        subtitle={`${state.trackers.length} custom ${state.trackers.length === 1 ? 'tracker' : 'trackers'}, and endless possibilities.`}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        {state.trackers.map((t) => {
          const count = state.entries.filter((e) => e.trackerId === t.id).length;
          return (
            <Pressable
              key={t.id}
              onPress={() => go(`/tracker/${t.id}`)}
              style={{ flex: 1, minWidth: 260 }}
            >
              <Card style={{ gap: 15 }}>
                <View style={S.between}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      backgroundColor: C.redSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: RADIUS.icon,
                    }}
                  >
                    <Icon name={trackerIcon(t)} color={C.red} size={18} />
                  </View>
                  <Icon name="arrow-up-right" size={17} />
                </View>
                <T size={18} weight="600">
                  {t.name}
                </T>
                <T size={12} color={C.muted}>
                  {t.description}
                </T>
                <View style={S.wrap}>
                  {t.fields.map((f) => (
                    <Badge key={f.id}>
                      {f.name}
                      {f.unit ? ` (${f.unit})` : ''}
                    </Badge>
                  ))}
                </View>
                <T color={C.subtle} size={10}>
                  {count} entries · {t.fields.length} custom fields
                </T>
              </Card>
            </Pressable>
          );
        })}
      </View>
      {!state.trackers.length && (
        <Card>
          <Empty
            icon="layers"
            title="A blank canvas, just for you."
            description="Start with a template below, or create something entirely your own."
          />
        </Card>
      )}
      <SectionTitle title="A few ideas to get you going" subtitle="Start here. Make it your own." />
      <Card style={{ paddingVertical: 0 }}>
        {TRACKER_TEMPLATES.map((t, index) => (
          <Pressable
            key={t.name}
            accessibilityRole="button"
            accessibilityLabel={`Use ${t.name} template`}
            onPress={() => addTemplate(t)}
            style={[
              S.row,
              {
                gap: 12,
                minHeight: 76,
                paddingVertical: 14,
                borderBottomWidth: index === TRACKER_TEMPLATES.length - 1 ? 0 : 1,
                borderColor: C.line,
              },
            ]}
          >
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
              <Icon name={trackerIcon(t)} color={C.red} size={18} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <T size={14} weight="600">
                {t.name}
              </T>
              <T size={12} color={C.muted}>
                {t.description}
              </T>
            </View>
            <Icon name="plus" size={16} color={C.muted} />
          </Pressable>
        ))}
      </Card>
      <TrackerEditor
        visible={show}
        tracker={template}
        onClose={() => setShow(false)}
        onSave={(t) => {
          update((s) => ({ ...s, trackers: [...s.trackers, t] }));
          setShow(false);
          notify('A new space for your life');
          go(`/tracker/${t.id}`);
        }}
      />
    </View>
  );
}
export function TrackerEditor(props: {
  visible: boolean;
  onClose: () => void;
  onSave: (t: Tracker) => void;
  tracker?: Tracker;
}) {
  return props.visible ? <TrackerEditorForm {...props} /> : null;
}
function TrackerEditorForm({
  visible,
  onClose,
  onSave,
  tracker,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (t: Tracker) => void;
  tracker?: Tracker;
}) {
  const { C, S } = useTheme();
  const [category, setCategory] = useState(tracker?.category || 'general');
  const [name, setName] = useState(tracker?.name || '');
  const [description, setDescription] = useState(tracker?.description || '');
  const [icon, setIcon] = useState(tracker?.icon || 'layers');
  const [fields, setFields] = useState<TrackerField[]>(
    () =>
      tracker?.fields.map((f) => ({ ...f })) || [{ id: uid(), name: '', type: 'number', unit: '' }],
  );
  const [error, setError] = useState('');
  const change = (id: string, patch: Partial<TrackerField>) =>
    setFields((fs) => fs.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const save = () => {
    if (!name.trim()) return setError('Give your tracker a name.');
    if (!fields.length || fields.some((f) => !f.name.trim()))
      return setError('Add at least one field, and give each field a name.');
    if (new Set(fields.map((f) => f.name.trim().toLowerCase())).size !== fields.length)
      return setError('Each field needs a different name.');
    onSave({
      ...tracker,
      category,
      id: tracker?.id || uid(),
      name: name.trim(),
      description: description.trim(),
      icon,
      fields: fields.map((f) => ({ ...f, name: f.name.trim(), unit: f.unit.trim() })),
    });
  };
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Make it completely yours."
      subtitle="Choose your fields. Keep as much detail as you like."
      wide
    >
      <View style={S.wrap}>
        <Chip
          label="General tracker"
          selected={category === 'general'}
          onPress={() => setCategory('general')}
        />
        <Chip
          label="Activity / sport"
          selected={category === 'activity'}
          onPress={() => setCategory('activity')}
        />
      </View>
      <Field
        label="Tracker name"
        placeholder="e.g. My swimming journal"
        value={name}
        onChangeText={setName}
      />
      <Field
        label="A little description"
        placeholder="What would you like to keep track of?"
        value={description}
        onChangeText={setDescription}
      />
      <View style={S.wrap}>
        {[
          'layers',
          'book',
          'heart',
          'swimming',
          'badminton',
          'cricket',
          'running',
          'cycling',
          'tennis',
          'football',
          'coffee',
          'leaf',
          'game',
          'target',
        ].map((i) => (
          <Chip key={i} label="" icon={i} selected={i === icon} onPress={() => setIcon(i)} />
        ))}
      </View>
      <SectionTitle
        title="Your custom fields"
        subtitle="Numbers for progress. Text for the details."
      />
      {fields.map((f, i) => (
        <View
          key={f.id}
          style={{ backgroundColor: C.bg, borderRadius: RADIUS.control, padding: 16, gap: 12 }}
        >
          <View style={S.between}>
            <T size={10} color={C.muted}>
              FIELD {i + 1}
            </T>
            <IconButton
              name="trash"
              label={`Remove field ${i + 1}`}
              onPress={() => setFields(fields.filter((item) => item.id !== f.id))}
            />
          </View>
          <Field
            label="Field name"
            value={f.name}
            onChangeText={(v) => change(f.id, { name: v })}
            placeholder="e.g. Distance"
          />
          <View style={[S.row, { gap: 8, flexWrap: 'wrap' }]}>
            <Chip
              label="Number"
              selected={f.type === 'number'}
              onPress={() => change(f.id, { type: 'number' })}
            />
            <Chip
              label="Text"
              selected={f.type === 'text'}
              onPress={() => change(f.id, { type: 'text' })}
            />
            <Chip
              label={f.required === false ? 'Optional' : 'Required'}
              selected={f.required !== false}
              onPress={() => change(f.id, { required: f.required === false })}
            />
            <View style={{ flex: 1, minWidth: 95 }}>
              <Field
                placeholder="Unit (optional)"
                value={f.unit}
                onChangeText={(v) => change(f.id, { unit: v })}
              />
            </View>
          </View>
        </View>
      ))}
      <Button
        variant="secondary"
        icon="plus"
        disabled={fields.length >= 20}
        onPress={() => setFields([...fields, { id: uid(), name: '', type: 'number', unit: '' }])}
      >
        Add a field
      </Button>
      {!!error && (
        <T color={C.red} size={12}>
          {error}
        </T>
      )}
      <Button icon="check" onPress={save}>
        Save my tracker
      </Button>
    </Sheet>
  );
}
export function TrackerDetail({ trackerId }: { trackerId?: string } = {}) {
  const { C, S } = useTheme();
  const go = useGo();
  const params = useLocalSearchParams<{ id: string }>();
  const id = trackerId || params.id;
  const { state, update, addEntry, notify } = useLife();
  const { width, fontScale } = useWindowDimensions();
  const t = state.trackers.find((t) => t.id === id);
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [metric, setMetric] = useState<string | null>(null);
  const openLog = useCallback(() => {
    setValues({});
    setNotes('');
    setError('');
    setShow(true);
  }, [setValues, setNotes, setError, setShow]);
  const openEditor = useCallback(() => setEditing(true), [setEditing]);
  useRouteCommand({ log: openLog, edit: openEditor });
  if (!t)
    return (
      <Empty
        title="This tracker isn’t here."
        description="It may have been removed. You can create a new space any time."
        action={<Button onPress={() => go('/trackers')}>Back to trackers</Button>}
      />
    );
  const entries = state.entries
    .filter((e) => e.trackerId === id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const numeric = t.fields.filter((f) => f.type === 'number');
  const field =
    numeric.find((f) => f.id === metric) ||
    numeric.find((f) => entries.some((e) => typeof e.values?.[f.id] === 'number')) ||
    numeric[0];
  const chartEntries = entries
    .filter((e) => field && typeof e.values?.[field.id] === 'number')
    .slice(0, 7)
    .reverse();
  const save = () => {
    try {
      addEntry(trackerEntry(t, values, notes));
    } catch (err) {
      return setError(err instanceof Error ? err.message : 'Check your fields.');
    }
    setShow(false);
  };
  return (
    <View style={S.stack}>
      <PageTitle
        title={t.name}
        subtitle={t.description || 'Every detail, exactly how you like it.'}
        headerAction={{
          icon: 'plus',
          label: t.category === 'activity' ? 'Log session' : 'Add an entry',
          onPress: openLog,
        }}
        headerSecondaryAction={{ icon: 'edit', label: 'Edit tracker', onPress: openEditor }}
      />
      <SectionRecapLink section={`tracker:${t.id}`} label="Make an activity card" />
      {!!entries.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          <Card
            style={{
              flex: 1,
              minWidth: 110,
              flexBasis: '45%',
              backgroundColor: C.black,
              borderColor: C.black,
            }}
          >
            <T size={10} color="#9898A2">
              MOMENTS DOCUMENTED
            </T>
            <T size={26} color={C.white} weight="600" style={{ marginTop: 12 }}>
              {entries.length}
            </T>
          </Card>
          {numeric
            .filter((f) => entries.some((e) => typeof e.values?.[f.id] === 'number'))
            .slice(0, 3)
            .map((f) => {
              const logged = entries.filter((e) => typeof e.values?.[f.id] === 'number');
              const total = logged.reduce((n, e) => n + Number(e.values?.[f.id] || 0), 0);
              return (
                <Card key={f.id} style={{ flex: 1, minWidth: 110, flexBasis: '45%' }}>
                  <T size={10} color={C.muted}>
                    {f.name.toUpperCase()} · AVERAGE
                  </T>
                  <T size={24} weight="600" style={{ marginTop: 12 }}>
                    {logged.length ? Math.round((total / logged.length) * 10) / 10 : '—'}
                    <T size={12} color={C.muted}>
                      {' '}
                      {f.unit}
                    </T>
                  </T>
                </Card>
              );
            })}
        </View>
      )}
      {field && entries.length > 0 && (
        <Card>
          <SectionTitle
            title="Your progress, your way"
            subtitle="Your latest seven entries."
            action={
              <View style={S.wrap}>
                {numeric.map((f) => (
                  <Chip
                    key={f.id}
                    label={f.name}
                    selected={field.id === f.id}
                    onPress={() => setMetric(f.id)}
                  />
                ))}
              </View>
            }
          />
          {chartEntries.length ? (
            <Bars
              values={chartEntries.map((e) => Number(e.values?.[field.id] || 0))}
              labels={chartEntries.map((e) =>
                new Date(e.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              )}
              unit={` ${field.unit}`}
              height={170}
            />
          ) : (
            <Empty
              icon="chart"
              title="A little data, a little insight."
              description="Your progress will appear as you add entries."
            />
          )}
        </Card>
      )}
      <Card>
        <SectionTitle
          title="Session history"
          subtitle={`${entries.length} entries in your ${t.name.toLowerCase()} story.`}
        />
        {entries.slice(0, 40).map((e) => (
          <Pressable
            key={e.id}
            onPress={() => go(`/timeline?entry=${e.id}`)}
            style={{ borderTopWidth: 1, borderColor: C.line, paddingVertical: 18, gap: 12 }}
          >
            <View style={S.between}>
              <T size={11} color={C.muted}>
                {new Date(e.at).toLocaleString()}
              </T>
              <Icon name="arrow-up-right" size={15} />
            </View>
            <View style={S.wrap}>
              {t.fields.map((f) => (
                <View key={f.id} style={{ minWidth: width < 600 ? 100 : 140, gap: 3 }}>
                  <T size={9} color={C.muted}>
                    {f.name.toUpperCase()}
                  </T>
                  <T weight="500">
                    {String(e.values?.[f.id] ?? '—')}{' '}
                    <T size={11} color={C.muted}>
                      {f.unit}
                    </T>
                  </T>
                </View>
              ))}
            </View>
            {!!e.notes && (
              <T size={12} color={C.muted}>
                {e.notes}
              </T>
            )}
          </Pressable>
        ))}
        {!entries.length && (
          <Empty
            icon={trackerIcon(t)}
            title="Your first entry is waiting."
            description="Start with one little detail. The story grows from there."
          />
        )}
      </Card>
      <Sheet
        visible={show}
        onClose={() => setShow(false)}
        title={`Log ${t.name.toLowerCase()}`}
        subtitle="Your session, one detail at a time."
        footer={
          <View style={{ gap: 12 }}>
            <LogError message={error} />
            <Button onPress={save} icon="check">
              Save entry
            </Button>
          </View>
        }
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {t.fields.map((f) => (
            <View
              key={f.id}
              style={{
                flexGrow: 1,
                flexBasis: f.type === 'number' && width >= 390 && fontScale <= 1.2 ? '46%' : '100%',
              }}
            >
              {f.type === 'number' ? (
                <LogNumberField
                  label={`${f.name}${f.required === false ? ' · optional' : ''}`}
                  unit={f.unit}
                  value={values[f.id] || ''}
                  onChangeText={(v) => setValues((previous) => ({ ...previous, [f.id]: v }))}
                />
              ) : (
                <Field
                  label={`${f.name}${f.unit ? ` (${f.unit})` : ''}${f.required === false ? ' · optional' : ''}`}
                  placeholder={f.name}
                  value={values[f.id] || ''}
                  onChangeText={(v) => setValues((previous) => ({ ...previous, [f.id]: v }))}
                />
              )}
            </View>
          ))}
        </View>
        <Field
          label="Notes (optional)"
          placeholder="Anything worth remembering?"
          value={notes}
          onChangeText={setNotes}
          multiline
          style={{ minHeight: 110 }}
        />
      </Sheet>
      <TrackerEditor
        visible={editing}
        tracker={t}
        onClose={() => setEditing(false)}
        onSave={(next) => {
          update((s) => ({ ...s, trackers: s.trackers.map((t) => (t.id === next.id ? next : t)) }));
          setEditing(false);
          notify('Tracker updated. Existing entries are preserved.');
        }}
      />
      <Button
        variant="secondary"
        icon="sliders"
        onPress={() => go(`/customize-tabs?target=${encodeURIComponent(`tracker:${t.id}`)}`)}
      >
        Customize tab shortcut
      </Button>
      <ConfirmButton
        onConfirm={() => {
          update((s) => removeTracker(s, t.id));
          go('/trackers');
          notify('Tracker removed. Its entries remain in your timeline.');
        }}
      >
        Remove this tracker
      </ConfirmButton>
    </View>
  );
}
