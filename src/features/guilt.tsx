import React, { useMemo, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import type { GuiltRival, GuiltSettings } from '@/data/types';
import {
  defaultGuilt,
  guiltBoard,
  guiltMetrics,
  guiltRoast,
  guiltStats,
  guiltWindow,
  rivalError,
  saveRival,
} from '@/data/guilt';
import { calendarDate, offsetDay, validDayKey } from '@/data/calendar';
import { uid } from '@/lib/format';
import { useGo } from '@/components/life/shell';
import { useRouteCommand } from '@/components/life/route-command';
import {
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
import { RADIUS } from '@/components/life/radius';

const shortDate = (date: string) =>
  calendarDate(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const rangeLabel = (start: string, end: string) =>
  `${shortDate(start)} – ${shortDate(end)}, ${calendarDate(end).getFullYear()}`;
export default function Guilt() {
  const { state, today, update, notify } = useLife();
  const { C, S } = useTheme();
  const go = useGo();
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 360;
  const settings = state.guilt || defaultGuilt();
  const [period, setPeriod] = useState(0);
  const [pane, setPane] = useState<'metrics' | 'settings' | 'results' | null>(null);
  const [editor, setEditor] = useState<{ rival?: GuiltRival } | null>(null);
  const end = offsetDay(today, -period * 7);
  const stats = useMemo(() => guiltStats(state, end, today), [state, end, today]);
  const metric = stats.metrics.find((m) => m.id === settings.metric) || stats.metrics[0];
  const board = guiltBoard(state, stats, metric);
  const roast = guiltRoast(metric, board, settings.tone);
  const you = board.find((r) => r.source === 'self')!;
  const rival = board.find((r) => r.source === 'manual');
  const leader = board[0];
  const gap = Math.max(0, leader.value - metric.current);
  const matching = settings.rivals.filter((r) => r.metric === metric.id && r.endDate === end);
  const allResults = [...settings.rivals].sort(
    (a, b) => b.endDate.localeCompare(a.endDate) || a.name.localeCompare(b.name),
  );
  const patch = (next: Partial<GuiltSettings>) =>
    update((s) => ({ ...s, guilt: { ...(s.guilt || defaultGuilt()), ...next } }));
  const openRival = () => {
    setPane(null);
    setEditor({});
  };
  useRouteCommand({ rival: openRival, settings: () => setPane('settings') });
  const maxDay = Math.max(1, ...metric.days.map((d) => d.value));
  return (
    <View style={S.stack}>
      <PageTitle
        title="Hall of Guilt"
        subtitle="Your ambition. Cross-examined."
        headerSecondaryAction={{
          icon: 'flame',
          label: 'Roast preferences',
          onPress: () => setPane('settings'),
        }}
      />
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: C.line }}>
          {['Last 7 days', 'Previous 7'].map((label, i) => (
            <Pressable
              key={label}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: period === i }}
              onPress={() => setPeriod(i)}
              style={{
                flex: 1,
                minHeight: 46,
                padding: 10,
                borderBottomWidth: 2,
                borderBottomColor: period === i ? C.red : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <T size={13} weight="600" color={period === i ? C.ink : C.muted}>
                {label}
              </T>
            </Pressable>
          ))}
        </View>
        <View style={[S.between, { flexWrap: 'wrap', gap: 8 }]}>
          <T size={12} color={C.muted}>
            {rangeLabel(stats.window.start, end)}
            {period === 0 ? ' · includes today' : ''}
          </T>
          <T size={11} color={C.red} weight="600">
            Local comparisons
          </T>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose comparison activity"
        onPress={() => setPane('metrics')}
        style={[S.card, S.row, { padding: 14, gap: 12 }]}
      >
        <View style={{ backgroundColor: C.redSoft, borderRadius: RADIUS.icon, padding: 9 }}>
          <Icon name={metric.icon} size={19} color={C.red} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={10} color={C.muted}>
            THE ARENA
          </T>
          <T size={16} weight="600">
            {metric.name}
          </T>
        </View>
        <T size={12} color={C.muted}>
          Change
        </T>
        <Icon name="chevron-down" size={16} color={C.muted} />
      </Pressable>
      <Card style={{ gap: 20, padding: 20 }}>
        <View style={S.between}>
          <View style={[S.row, { gap: 8 }]}>
            <Icon name="flame" size={18} color={C.red} />
            <T size={10} weight="600" color={C.red} style={{ letterSpacing: 1.4 }}>
              THE RECEIPTS
            </T>
          </View>
          <T size={11} color={C.muted}>
            {settings.tone === 'brutal'
              ? 'Brutal · swearing'
              : settings.tone === 'dry'
                ? 'Dry humour'
                : 'Roasts off'}
          </T>
        </View>
        <View style={{ gap: 10 }}>
          <T size={compact ? 26 : 30} weight="700" style={{ letterSpacing: -0.9 }}>
            {roast.title}
          </T>
          {settings.tone !== 'off' && (
            <T size={15} color={C.muted}>
              {roast.body}
            </T>
          )}
        </View>
        <View
          style={{
            flexDirection: width / fontScale < 300 ? 'column' : 'row',
            gap: 16,
            paddingTop: 18,
            borderTopWidth: 1,
            borderColor: C.line,
          }}
        >
          {[
            { label: 'YOU LOGGED', value: metric.current, red: true },
            {
              label: rival ? `${rival.name.toUpperCase()} · MANUAL` : 'PREVIOUS 7 DAYS',
              value: rival?.value ?? metric.previous,
              red: false,
            },
          ].map((item) => (
            <View key={item.label} style={{ flex: 1, minWidth: 0, gap: 5 }}>
              <T size={10} color={C.muted} weight="600" lines={2}>
                {item.label}
              </T>
              <T
                size={36}
                weight="700"
                color={item.red ? C.red : C.ink}
                style={{ fontVariant: ['tabular-nums'], letterSpacing: -1 }}
              >
                {item.value.toLocaleString()}{' '}
                <T size={13} color={C.muted}>
                  {metric.unit}
                </T>
              </T>
            </View>
          ))}
        </View>
        <View style={{ gap: 10, backgroundColor: C.bg, padding: 14, borderRadius: RADIUS.control }}>
          <T size={13} weight="600">
            {rival
              ? gap > 0
                ? `${gap.toLocaleString()} ${metric.unit} behind the top logged result`
                : leader.value === 0
                  ? 'No positive results on this board yet'
                  : board.filter((r) => r.value === you.value).length > 1
                    ? `Tied #${you.rank} on this local board`
                    : `#${you.rank} on this local board`
              : `${metric.current >= metric.previous ? '+' : '−'}${Math.abs(metric.current - metric.previous).toLocaleString()} ${metric.unit} vs the previous 7 days`}
          </T>
          <T size={12} color={C.muted}>
            One next action. No heroic catch-up required.
          </T>
          <Button
            icon={metric.icon}
            onPress={() =>
              go(`${metric.path}${metric.path.includes('?') ? '&' : '?'}request=${uid()}`)
            }
          >
            {metric.action}
          </Button>
        </View>
      </Card>
      <View style={{ gap: 10 }}>
        <SectionTitle
          title="The board"
          subtitle={`${metric.name} · same seven days`}
          action={
            <Button small variant="ghost" icon="plus" onPress={openRival}>
              Add rival
            </Button>
          }
        />
        <Card style={{ paddingVertical: 0 }}>
          {board.map((row, i) => (
            <View
              key={row.id}
              style={[
                S.row,
                { paddingVertical: 16, gap: 12, borderTopWidth: i ? 1 : 0, borderColor: C.line },
              ]}
            >
              <T
                size={17}
                weight="700"
                color={row.source === 'self' ? C.red : C.muted}
                style={{ minWidth: 28 }}
              >
                #{row.rank}
              </T>
              <View style={{ flex: 1, gap: 2 }}>
                <T size={15} weight="600">
                  {row.name}
                </T>
                <T size={11} color={C.muted}>
                  {row.source === 'self' ? 'From your logs' : 'Entered by you · unverified'}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end', maxWidth: '34%' }}>
                <T size={20} weight="700">
                  {row.value.toLocaleString()}
                </T>
                <T size={10} color={C.muted}>
                  {metric.unit}
                </T>
              </View>
              {row.source === 'manual' && (
                <IconButton
                  name="edit"
                  label={`Edit rival result: ${row.name}`}
                  onPress={() => setEditor({ rival: matching.find((r) => r.id === row.id) })}
                />
              )}
            </View>
          ))}
        </Card>
        {!rival && (
          <View style={{ gap: 5, paddingHorizontal: 2 }}>
            <T size={13} weight="600">
              A rivalry needs a second set of receipts.
            </T>
            <T size={12} color={C.muted}>
              Add someone’s total for these exact dates. Until then, your comparison is with your
              previous seven days.
            </T>
          </View>
        )}
        <T size={11} color={C.muted}>
          Rival totals are manually entered, not live community rankings. No other user data is
          connected yet.
        </T>
        {!!allResults.length && (
          <Button
            small
            variant="ghost"
            onPress={() => setPane('results')}
          >{`Manage saved results (${allResults.length})`}</Button>
        )}
      </View>
      <Card style={{ gap: 16 }}>
        <SectionTitle
          title="Your attendance record"
          subtitle="Only what you logged. No imaginary effort."
        />
        <View style={{ flexDirection: 'row', gap: compact ? 5 : 10, alignItems: 'flex-end' }}>
          {metric.days.map((day) => (
            <View
              key={day.date}
              accessible
              accessibilityLabel={`${day.date}: ${day.value} ${metric.unit}`}
              style={{ flex: 1, minWidth: 0, gap: 6, alignItems: 'center' }}
            >
              <T size={10} color={C.muted}>
                {day.value.toLocaleString()}
              </T>
              <View
                style={{
                  height: 70,
                  width: '100%',
                  backgroundColor: C.bg,
                  borderRadius: RADIUS.small,
                  justifyContent: 'flex-end',
                  overflow: 'hidden',
                }}
              >
                {!!day.value && (
                  <View
                    style={{
                      height: `${Math.max(3, (day.value / maxDay) * 100)}%`,
                      backgroundColor: C.red,
                    }}
                  />
                )}
              </View>
              <T size={10} color={C.muted}>
                {calendarDate(day.date).toLocaleDateString('en-US', { weekday: 'narrow' })}
              </T>
            </View>
          ))}
        </View>
        <T size={12} color={C.muted}>
          {metric.rule}
        </T>
      </Card>
      <Sheet
        visible={pane === 'metrics'}
        onClose={() => setPane(null)}
        title="Choose your arena"
        subtitle="Compare one activity and one unit at a time."
      >
        {stats.metrics.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`Compare ${item.name}`}
            accessibilityState={{ selected: item.id === metric.id }}
            onPress={() => {
              patch({ metric: item.id });
              setPane(null);
            }}
            style={[
              S.row,
              {
                gap: 12,
                minHeight: 62,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderColor: C.line,
              },
            ]}
          >
            <Icon name={item.icon} size={19} color={C.red} />
            <View style={{ flex: 1 }}>
              <T size={15} weight="600">
                {item.name}
              </T>
              <T size={12} color={C.muted}>
                {item.current.toLocaleString()} {item.unit} logged
              </T>
            </View>
            {item.id === metric.id && <Icon name="check" size={18} color={C.red} />}
          </Pressable>
        ))}
      </Sheet>
      <Sheet
        visible={pane === 'settings'}
        onClose={() => setPane(null)}
        title="Set the heat"
        subtitle="The receipts stay. You choose the commentary."
      >
        <T size={13} weight="600">
          Roast level
        </T>
        <View style={S.wrap}>
          {(
            [
              { id: 'off', label: 'Off' },
              { id: 'dry', label: 'Dry humour' },
              { id: 'brutal', label: 'Brutal + swearing' },
            ] as const
          ).map((tone) => (
            <Chip
              key={tone.id}
              label={tone.label}
              selected={settings.tone === tone.id}
              onPress={() => patch({ tone: tone.id })}
            />
          ))}
        </View>
        <T size={12} color={C.muted}>
          Brutal mode swears at your logged performance. Wins get their flowers, too.
        </T>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="Show Hall of Guilt on Today"
          accessibilityState={{ checked: settings.showOnToday }}
          onPress={() => patch({ showOnToday: !settings.showOnToday })}
          style={[S.row, { gap: 12, minHeight: 56 }]}
        >
          <Icon name={settings.showOnToday ? 'check-circle' : 'plus'} size={21} color={C.red} />
          <View style={{ flex: 1 }}>
            <T weight="600">Show on Today</T>
            <T size={12} color={C.muted}>
              A quick reality check on your home screen.
            </T>
          </View>
        </Pressable>
      </Sheet>
      <Sheet
        visible={pane === 'results'}
        onClose={() => setPane(null)}
        title="Saved rival results"
        subtitle="Each result belongs to one exact seven-day window."
      >
        {!allResults.length && (
          <Empty
            title="No rival results"
            description="Add a result from the board to start comparing."
            icon="flame"
          />
        )}
        {allResults.map((result) => (
          <Card key={result.id} style={{ gap: 10 }}>
            <View style={S.between}>
              <T size={16} weight="600">
                {result.name}
              </T>
              <T weight="700" color={C.red}>
                {result.value.toLocaleString()}
              </T>
            </View>
            <T size={12} color={C.muted}>
              {stats.metrics.find((m) => m.id === result.metric)?.name || 'Removed activity'} ·{' '}
              {rangeLabel(result.startDate, result.endDate)}
            </T>
            <ConfirmButton
              onConfirm={() => {
                patch({ rivals: settings.rivals.filter((r) => r.id !== result.id) });
                notify('Rival result removed');
              }}
            >
              Remove result
            </ConfirmButton>
          </Card>
        ))}
      </Sheet>
      {editor && (
        <RivalEditor
          rival={editor.rival}
          metric={metric.id}
          end={end}
          onClose={() => setEditor(null)}
        />
      )}
    </View>
  );
}
function RivalEditor({
  rival,
  metric,
  end,
  onClose,
}: {
  rival?: GuiltRival;
  metric: string;
  end: string;
  onClose: () => void;
}) {
  const { state, today, update, notify } = useLife();
  const { C, S } = useTheme();
  const [name, setName] = useState(rival?.name || '');
  const [metricId, setMetric] = useState(rival?.metric || metric);
  const [value, setValue] = useState(rival ? String(rival.value) : '');
  const [ending, setEnding] = useState(rival?.endDate || end);
  const [error, setError] = useState('');
  const [chooseMetric, setChooseMetric] = useState(false);
  const options = guiltMetrics(state);
  const selected = options.find((m) => m.id === metricId);
  const save = () => {
    if (!value.trim()) return setError('Enter their logged total. Zero is allowed.');
    if (!validDayKey(ending) || ending > today)
      return setError('Use a real period-ending date, today or earlier.');
    const next = {
      id: rival?.id || uid(),
      name,
      metric: metricId,
      value: Number(value),
      startDate: offsetDay(ending, -6),
      endDate: ending,
    };
    const invalid = rivalError(next);
    if (invalid) return setError(invalid);
    try {
      update((s) => saveRival(s, next));
    } catch (err) {
      return setError(err instanceof Error ? err.message : 'Check this result.');
    }
    notify('Rival result saved locally');
    onClose();
  };
  return (
    <Sheet
      visible
      title={rival ? 'Edit rival result' : 'Add a rival result'}
      subtitle="Enter their actual total for the same seven days."
      onClose={onClose}
      footer={
        <View style={{ gap: 12 }}>
          <LogError message={error} />
          <Button icon="check" onPress={save}>
            Save rival result
          </Button>
        </View>
      }
    >
      <View
        style={{ backgroundColor: C.redSoft, borderRadius: RADIUS.control, padding: 14, gap: 4 }}
      >
        <T size={13} weight="600" color={C.red}>
          Manual comparison
        </T>
        <T size={12} color={C.muted}>
          This stays on your device. It does not create an account for them or verify their result.
        </T>
      </View>
      <Field
        label="Rival name"
        placeholder="Their name or nickname"
        maxLength={40}
        value={name}
        onChangeText={setName}
      />
      <Button
        variant="secondary"
        icon={selected?.icon || 'layers'}
        onPress={() => setChooseMetric(!chooseMetric)}
      >{`Activity: ${selected?.name || 'Removed activity'}`}</Button>
      {chooseMetric && (
        <View style={S.wrap}>
          {options.map((m) => (
            <Chip
              key={m.id}
              label={m.name}
              selected={metricId === m.id}
              onPress={() => {
                setMetric(m.id);
                setValue('');
                setChooseMetric(false);
              }}
            />
          ))}
        </View>
      )}
      <LogNumberField
        label="Their logged total"
        unit={selected?.unit || 'sessions'}
        value={value}
        onChangeText={setValue}
      />
      <Field
        label="Period ending"
        placeholder="YYYY-MM-DD"
        value={ending}
        onChangeText={setEnding}
      />
      {validDayKey(ending) && (
        <T size={12} color={C.muted}>
          {rangeLabel(guiltWindow(ending).start, ending)} · seven days, inclusive
        </T>
      )}
      {selected && (
        <T size={12} color={C.muted}>
          {selected.rule}
        </T>
      )}
      {!!rival && (
        <ConfirmButton
          onConfirm={() => {
            update((s) => ({
              ...s,
              guilt: {
                ...(s.guilt || defaultGuilt()),
                rivals: (s.guilt || defaultGuilt()).rivals.filter((r) => r.id !== rival.id),
              },
            }));
            notify('Rival result removed');
            onClose();
          }}
        >
          Remove result
        </ConfirmButton>
      )}
    </Sheet>
  );
}
