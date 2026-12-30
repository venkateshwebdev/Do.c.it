import { usePrivacy } from '@/components/life/privacy';
import { entrySections } from '@/data/privacy';
import { RADIUS } from '@/components/life/radius';
import React, { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import type { Entry } from '@/data/types';
import { useLife } from '@/data/store';
import { dayKey, duration, entryIcon, money, shiftedDay, sumDuration, time } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  Chip,
  ConfirmButton,
  Empty,
  Field,
  PageTitle,
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
import { QuickLog } from '@/components/life/quick-log';
import { useGo, useQuickLog } from '@/components/life/shell';
export default function Timeline() {
  const { entry } = useLocalSearchParams<{ entry?: string }>();
  return <TimelineContent key={entry || 'all'} initialEntryId={entry} />;
}
function TimelineContent({ initialEntryId }: { initialEntryId?: string }) {
  const { C, S } = useTheme();
  const { locks } = usePrivacy();
  const { state, update, notify } = useLife();
  const log = useQuickLog();
  const go = useGo();
  const create = useCallback(() => log(), [log]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All moments');
  const [period, setPeriod] = useState('All time');
  const [selected, setSelected] = useState<Entry | undefined>(() =>
    state.entries.find((e) => e.id === initialEntryId),
  );
  const [editing, setEditing] = useState(false);
  const [limit, setLimit] = useState(40);
  const filtered = state.entries
    .filter(
      (e) =>
        `${e.title} ${e.notes || ''} ${e.category || ''}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (filter === 'All moments' ||
          (filter === 'Activities'
            ? ['activity', 'game'].includes(e.kind)
            : filter === 'Money'
              ? ['expense', 'income'].includes(e.kind)
              : filter === 'Fitness'
                ? e.kind === 'workout'
                : filter === 'Journal'
                  ? e.kind === 'journal'
                  : filter === 'Custom'
                    ? e.kind === 'custom'
                    : ['water', 'sleep'].includes(e.kind))) &&
        (period === 'All time' ||
          (period === 'Today'
            ? dayKey(e.at) === dayKey()
            : new Date(e.at) >= new Date(dayKey(shiftedDay(-6)) + 'T00:00:00'))),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  if (!state.entries.length)
    return (
      <View style={S.stack}>
        <PageTitle title="Timeline" subtitle="Your day, in order." />
        <Card>
          <Empty
            icon="clock"
            title="Your timeline starts here"
            description="Log an activity, expense, or reflection to begin."
            action={
              <Button icon="plus" onPress={() => log()}>
                Log a moment
              </Button>
            }
          />
        </Card>
      </View>
    );
  const page = filtered.slice(0, limit);
  return (
    <View style={S.stack}>
      <PageTitle
        eyebrow="THE BIG PICTURE"
        title="Timeline"
        subtitle="Your day, in order."
        headerAction={{ icon: 'plus', label: 'Log a moment', onPress: create }}
      />
      <View style={[S.row, { gap: 16, flexWrap: 'wrap' }]}>
        <Card style={{ flex: 1, minWidth: 145 }}>
          <T size={10} color={C.muted}>
            MOMENTS CAPTURED
          </T>
          <T size={28} weight="600">
            {filtered.length}
          </T>
        </Card>
        <Card style={{ flex: 1, minWidth: 145 }}>
          <T size={10} color={C.muted}>
            TIME DOCUMENTED
          </T>
          <T size={28} weight="600">
            {duration(sumDuration(filtered.filter((e) => !['sleep'].includes(e.kind))))}
          </T>
        </Card>
      </View>
      <View style={S.wrap}>
        {['All moments', 'Activities', 'Money', 'Fitness', 'Journal', 'Health', 'Custom'].map(
          (f) => (
            <Chip
              key={f}
              label={f}
              selected={filter === f}
              onPress={() => {
                setFilter(f);
                setLimit(40);
              }}
            />
          ),
        )}
      </View>
      <Card>
        <View style={[S.between, { flexWrap: 'wrap', marginBottom: 24 }]}>
          <View style={{ flex: 1, minWidth: 180 }}>
            <Field
              placeholder="Search moments, notes, categories…"
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <View style={S.wrap}>
            {['All time', 'This week', 'Today'].map((p) => (
              <Chip
                key={p}
                label={p}
                selected={period === p}
                onPress={() => {
                  setPeriod(p);
                  setLimit(40);
                }}
              />
            ))}
          </View>
        </View>
        {page.map((e, i) => (
          <View key={e.id}>
            {(i === 0 || dayKey(page[i - 1].at) !== dayKey(e.at)) && (
              <View
                style={{
                  paddingVertical: 15,
                  borderBottomWidth: 1,
                  borderColor: C.line,
                  marginBottom: 6,
                }}
              >
                <T size={11} weight="600" color={C.muted}>
                  {dayKey(e.at) === dayKey()
                    ? 'TODAY'
                    : new Date(e.at)
                        .toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                        .toUpperCase()}
                </T>
              </View>
            )}
            <Pressable
              onPress={() => setSelected(e)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                gap: 14,
                paddingVertical: 17,
                borderBottomWidth: 1,
                borderColor: C.line,
                backgroundColor: pressed ? C.bg : C.surface,
                alignItems: 'center',
              })}
            >
              <T size={11} color={C.muted} style={{ width: 38 }}>
                {time(e.at)}
              </T>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: RADIUS.icon,
                  backgroundColor: C.redSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={entryIcon(e)} color={C.red} size={16} />
              </View>
              <View style={S.flex}>
                <T size={13} weight="500">
                  {e.title}
                </T>
                <T size={11} color={C.muted} lines={1}>
                  {e.category || e.space}
                  {e.notes ? ` · ${e.notes}` : ''}
                </T>
              </View>
              <T size={12} weight="500">
                {e.kind === 'expense' || e.kind === 'income'
                  ? `${e.kind === 'expense' ? '−' : '+'}${money(e.amount || 0, state.profile.currency)}`
                  : e.duration
                    ? duration(e.duration)
                    : e.kind === 'water'
                      ? `${e.amount} ml`
                      : ''}
              </T>
              <Icon name="chevron-right" size={14} />
            </Pressable>
          </View>
        ))}
        {!page.length && (
          <Empty
            icon="search"
            title="A little quiet here."
            description="Try a different search, or capture a moment to start your story."
            action={
              <Button small onPress={() => log()}>
                Add a moment
              </Button>
            }
          />
        )}
        {filtered.length > limit && (
          <Button variant="ghost" style={{ marginTop: 20 }} onPress={() => setLimit(limit + 40)}>
            Show more moments
          </Button>
        )}
      </Card>
      <Sheet
        visible={!!selected && !editing}
        onClose={() => setSelected(undefined)}
        title={selected?.title || 'Your moment'}
        subtitle={selected ? new Date(selected.at).toLocaleString() : ''}
      >
        {selected && (
          <>
            <View style={[S.row, { gap: 8, flexWrap: 'wrap' }]}>
              <Badge red>{selected.space}</Badge>
              <Badge>{selected.kind}</Badge>
              {!!selected.category && <Badge>{selected.category}</Badge>}
            </View>
            {selected.duration !== undefined && (
              <T size={26} weight="600">
                {duration(selected.duration)}
              </T>
            )}
            {selected.amount !== undefined && (
              <T size={26} weight="600">
                {selected.kind === 'water'
                  ? `${selected.amount} ml`
                  : money(selected.amount, state.profile.currency)}
              </T>
            )}
            {!!selected.mood && (
              <T>Feeling {['rough', 'low', 'okay', 'good', 'great'][selected.mood - 1]}</T>
            )}
            <T color={C.muted}>{selected.notes || 'No notes for this moment.'}</T>
            {selected.values &&
              Object.entries(selected.values).map(([key, value]) => (
                <View style={S.between} key={key}>
                  <T color={C.muted}>
                    {state.trackers
                      .find((t) => t.id === selected.trackerId)
                      ?.fields.find((f) => f.id === key)?.name || key}
                  </T>
                  <T weight="500">{String(value)}</T>
                </View>
              ))}
            {['activity', 'workout', 'game', 'custom'].includes(selected.kind) &&
              !['money', 'health'].includes(selected.space) &&
              !entrySections(selected).some((key) => locks.includes(key)) && (
                <Button
                  variant="secondary"
                  icon="upload"
                  onPress={() => {
                    const id = selected.id;
                    setSelected(undefined);
                    go(`/recap?entry=${encodeURIComponent(id)}`);
                  }}
                >
                  Make a share card
                </Button>
              )}
            {!['custom', 'workout'].includes(selected.kind) && (
              <Button variant="secondary" icon="edit" onPress={() => setEditing(true)}>
                Edit moment
              </Button>
            )}
            <ConfirmButton
              onConfirm={() => {
                update((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== selected.id) }));
                setSelected(undefined);
                notify('Moment removed');
              }}
            >
              Delete moment
            </ConfirmButton>
          </>
        )}
      </Sheet>
      <QuickLog
        visible={editing}
        entry={selected}
        onClose={() => {
          setEditing(false);
          setSelected(undefined);
        }}
      />
    </View>
  );
}
