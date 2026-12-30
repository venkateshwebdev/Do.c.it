import { usePrivacy } from './privacy';
import { entrySections } from '@/data/privacy';
import React, { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import type { Entry, EntryKind, Space } from '@/data/types';
import { SPACES } from '@/data/catalog';
import { dayKey, time } from '@/lib/format';
import { Button, Chip, Field, Sheet, T, useTheme } from './ui';
import { Icon } from './icon';
import { RADIUS } from './radius';
import { LogChoiceRow, LogError, LogNumberField } from './log-fields';
const kinds: { kind: EntryKind; label: string; icon: string; description: string }[] = [
  { kind: 'activity', label: 'Activity', icon: 'clock', description: 'Movement, work & more' },
  { kind: 'expense', label: 'Expense', icon: 'wallet', description: 'Where your money goes' },
  { kind: 'income', label: 'Income', icon: 'arrow-down', description: 'Money coming in' },
  { kind: 'journal', label: 'Reflection', icon: 'book', description: 'Thoughts & how you feel' },
  { kind: 'water', label: 'Water', icon: 'drop', description: 'Your daily hydration' },
  { kind: 'sleep', label: 'Sleep', icon: 'moon', description: 'Rest & recovery' },
  { kind: 'game', label: 'Gaming', icon: 'game', description: 'Playtime & results' },
];
export function QuickLog(props: {
  visible: boolean;
  onClose: () => void;
  initialKind?: EntryKind;
  entry?: Entry;
}) {
  return props.visible ? <QuickLogForm {...props} /> : null;
}
function QuickLogForm({
  visible,
  onClose,
  initialKind = 'activity',
  entry,
}: {
  visible: boolean;
  onClose: () => void;
  initialKind?: EntryKind;
  entry?: Entry;
}) {
  const { C, S } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale > 1.2;
  const { state, addEntry, update, notify } = useLife();
  const { authorize } = usePrivacy();
  const [kind, setKind] = useState<EntryKind>(entry?.kind || initialKind);
  const [title, setTitle] = useState(entry?.title || '');
  const [space, setSpace] = useState<Space>(entry?.space || 'personal');
  const [amount, setAmount] = useState(entry?.amount?.toString() || '');
  const [minutes, setMinutes] = useState(
    entry?.duration ? String(Math.round(entry.duration / 60)) : '',
  );
  const [notes, setNotes] = useState(entry?.notes || '');
  const [category, setCategory] = useState(
    entry?.category ||
      (initialKind === 'game' ? 'Played' : initialKind === 'income' ? 'Salary' : 'Food & drink'),
  );
  const [mood, setMood] = useState(entry?.mood || 4);
  const [date, setDate] = useState(() => dayKey(entry?.at));
  const [atTime, setAtTime] = useState(() => time(entry?.at || new Date().toISOString()));
  const [error, setError] = useState('');
  const [chooseKind, setChooseKind] = useState(false);
  const [chooseCategory, setChooseCategory] = useState(false);
  const [details, setDetails] = useState(!!entry);
  const [chooseSpace, setChooseSpace] = useState(false);
  const save = async () => {
    const resolvedTitle =
      title.trim() ||
      (kind === 'water'
        ? 'Water break'
        : kind === 'sleep'
          ? 'Sleep'
          : kind === 'journal'
            ? 'Daily reflection'
            : '');
    if (!resolvedTitle) return setError('Give this moment a short title.');
    if (
      ['expense', 'income', 'water'].includes(kind) &&
      (!Number.isFinite(Number(amount)) || Number(amount) <= 0)
    )
      return setError('Enter an amount greater than zero.');
    if (
      ['activity', 'sleep', 'game'].includes(kind) &&
      (!Number.isFinite(Number(minutes)) || Number(minutes) <= 0 || Number(minutes) > 1440)
    )
      return setError('Enter a duration between 1 and 1,440 minutes.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(atTime))
      return setError('Use a valid date (YYYY-MM-DD) and time (HH:mm).');
    const timestamp = new Date(`${date}T${atTime}:00`);
    if (Number.isNaN(timestamp.getTime()) || dayKey(timestamp) !== date)
      return setError('That date is not valid.');
    const next: Omit<Entry, 'id'> = {
      kind,
      title: resolvedTitle,
      space: ['expense', 'income'].includes(kind)
        ? 'money'
        : ['water', 'sleep'].includes(kind)
          ? 'health'
          : kind === 'game'
            ? 'gaming'
            : kind === 'journal'
              ? 'personal'
              : space,
      at: timestamp.toISOString(),
      notes: notes.trim(),
      ...(['expense', 'income', 'water'].includes(kind) ? { amount: Number(amount) } : {}),
      ...(['activity', 'sleep', 'game'].includes(kind)
        ? { duration: Math.round(Number(minutes) * 60) }
        : {}),
      ...(['expense', 'income', 'game'].includes(kind) ? { category } : {}),
      ...(kind === 'journal' ? { mood } : {}),
    };
    if (!(await authorize(entrySections(next), 'Unlock to save this private entry'))) return;
    if (entry) {
      update((s) => ({
        ...s,
        entries: s.entries.map((e) => (e.id === entry.id ? { ...entry, ...next } : e)),
      }));
      notify('Entry updated');
    } else addEntry(next);
    onClose();
  };
  const selectedKind = kinds.find((item) => item.kind === kind)!;
  const selectedSpace = SPACES.find((item) => item.id === space)!;
  const money = kind === 'expense' || kind === 'income';
  const titleLabel =
    kind === 'game'
      ? 'Game name'
      : kind === 'expense'
        ? 'What was it for?'
        : kind === 'income'
          ? 'Where did it come from?'
          : kind === 'activity'
            ? 'What did you do?'
            : 'Title (optional)';
  const durationPresets =
    kind === 'sleep'
      ? [6, 8, 9].map((hours) => ({ label: `${hours} hr`, value: String(hours * 60) }))
      : (kind === 'game' ? [30, 60, 120] : [15, 30, 60]).map((n) => ({
          label: `${n} min`,
          value: String(n),
        }));
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      contentKey={chooseKind ? 'types' : `form:${kind}`}
      title={
        chooseKind
          ? 'What are you logging?'
          : entry
            ? 'Edit entry'
            : `Log ${selectedKind.label.toLowerCase()}`
      }
      subtitle={chooseKind ? 'Choose a type. Make it part of your day.' : selectedKind.description}
      footer={
        chooseKind ? (
          <Button variant="secondary" icon="chevron-left" onPress={() => setChooseKind(false)}>
            {`Back to ${selectedKind.label.toLowerCase()}`}
          </Button>
        ) : (
          <View style={{ gap: 12 }}>
            <LogError message={error} />
            <Button icon="check" onPress={save}>
              {entry ? 'Save changes' : `Save ${selectedKind.label.toLowerCase()}`}
            </Button>
          </View>
        )
      }
    >
      {chooseKind ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {kinds.map((item) => {
            const selected = kind === item.kind;
            return (
              <Pressable
                key={item.kind}
                accessibilityRole="button"
                accessibilityLabel={`Log type: ${item.label}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  setKind(item.kind);
                  setChooseKind(false);
                  setChooseSpace(false);
                  setChooseCategory(false);
                  setError('');
                  setCategory(
                    item.kind === 'game'
                      ? 'Played'
                      : item.kind === 'income'
                        ? 'Salary'
                        : 'Food & drink',
                  );
                }}
                style={({ pressed }) => ({
                  flexBasis: compact ? '100%' : '47%',
                  flexGrow: 1,
                  gap: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: selected ? C.red : C.line,
                  borderRadius: RADIUS.card,
                  backgroundColor: selected ? C.redSoft : C.bg,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={S.between}>
                  <Icon name={item.icon} size={21} color={selected ? C.red : C.ink} />
                  {selected && <Icon name="check" size={16} color={C.red} />}
                </View>
                <View style={{ gap: 3 }}>
                  <T size={15} weight="600">
                    {item.label}
                  </T>
                  <T size={12} color={C.muted}>
                    {item.description}
                  </T>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <>
          {!entry && (
            <LogChoiceRow
              label="Entry type"
              value={selectedKind.label}
              icon={selectedKind.icon}
              accessibilityLabel="Change type"
              onPress={() => setChooseKind(true)}
            />
          )}
          <Field
            label={titleLabel}
            placeholder={
              kind === 'expense'
                ? 'e.g. Coffee with a friend'
                : kind === 'game'
                  ? 'What did you play?'
                  : kind === 'income'
                    ? 'e.g. Monthly salary'
                    : kind === 'activity'
                      ? 'e.g. Evening walk'
                      : 'Give this moment a name'
            }
            value={title}
            onChangeText={setTitle}
            style={{ minHeight: 58, fontSize: 18, fontWeight: '500' }}
          />
          {(money || kind === 'water') && (
            <LogNumberField
              label="Amount"
              unit={kind === 'water' ? 'ml' : state.profile.currency}
              icon={kind === 'water' ? 'drop' : 'wallet'}
              value={amount}
              onChangeText={setAmount}
              presets={
                kind === 'water'
                  ? [250, 500, 750].map((n) => ({ label: `${n} ml`, value: String(n) }))
                  : []
              }
            />
          )}
          {['activity', 'sleep', 'game'].includes(kind) && (
            <LogNumberField
              label="Duration"
              unit="minutes"
              icon="clock"
              value={minutes}
              onChangeText={setMinutes}
              presets={durationPresets}
            />
          )}
          {kind === 'activity' && (
            <View style={{ gap: 10 }}>
              <LogChoiceRow
                label="Space"
                value={selectedSpace.name}
                icon={selectedSpace.icon}
                expanded={chooseSpace}
                onPress={() => setChooseSpace(!chooseSpace)}
              />
              {chooseSpace && (
                <View style={S.wrap}>
                  {SPACES.map((item) => (
                    <Chip
                      key={item.id}
                      label={item.name}
                      icon={item.icon}
                      selected={space === item.id}
                      onPress={() => {
                        setSpace(item.id);
                        setChooseSpace(false);
                      }}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
          {money && (
            <View style={{ gap: 10 }}>
              <LogChoiceRow
                label="Category"
                value={category}
                icon="layers"
                expanded={chooseCategory}
                onPress={() => setChooseCategory(!chooseCategory)}
              />
              {chooseCategory && (
                <View style={S.wrap}>
                  {(kind === 'income'
                    ? ['Salary', 'Freelance', 'Gift', 'Other']
                    : [
                        'Food & drink',
                        'Groceries',
                        'Transport',
                        'Shopping',
                        'Subscriptions',
                        'Health',
                        'Other',
                      ]
                  ).map((item) => (
                    <Chip
                      key={item}
                      label={item}
                      selected={category === item}
                      onPress={() => {
                        setCategory(item);
                        setChooseCategory(false);
                      }}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
          {kind === 'game' && (
            <View style={{ gap: 10 }}>
              <T size={12} weight="600">
                Session result
              </T>
              <View style={S.wrap}>
                {['Played', 'Win', 'Loss', 'Draw'].map((item) => (
                  <Chip
                    key={item}
                    label={item}
                    selected={category === item}
                    onPress={() => setCategory(item)}
                  />
                ))}
              </View>
            </View>
          )}
          {kind === 'journal' && (
            <View style={{ gap: 10 }}>
              <T size={12} weight="600">
                How are you feeling?
              </T>
              <View style={S.wrap}>
                {['Rough', 'Low', 'Okay', 'Good', 'Great'].map((item, index) => (
                  <Chip
                    key={item}
                    label={item}
                    selected={mood === index + 1}
                    onPress={() => setMood(index + 1)}
                  />
                ))}
              </View>
            </View>
          )}
          <LogChoiceRow
            label={kind === 'journal' ? 'Date & time' : 'Date & notes'}
            value={`${date === dayKey() ? 'Today' : date} · ${atTime}${notes && kind !== 'journal' ? ' · Note added' : ''}`}
            icon="calendar"
            accessibilityLabel="Date and notes"
            expanded={details}
            onPress={() => setDetails(!details)}
          />
          {details && (
            <View style={{ flexDirection: compact ? 'column' : 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Field label="Date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" />
              </View>
              <View style={compact ? undefined : { width: 110 }}>
                <Field label="Time" value={atTime} onChangeText={setAtTime} placeholder="HH:mm" />
              </View>
            </View>
          )}
          {(details || kind === 'journal') && (
            <Field
              label={kind === 'journal' ? 'Your thoughts' : 'Notes (optional)'}
              placeholder={
                kind === 'journal' ? 'What’s on your mind?' : 'Anything you want to remember…'
              }
              multiline
              numberOfLines={4}
              style={{ minHeight: 110 }}
              value={notes}
              onChangeText={setNotes}
            />
          )}
        </>
      )}
    </Sheet>
  );
}
