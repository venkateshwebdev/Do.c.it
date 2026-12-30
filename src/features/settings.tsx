import { PrivacySettings, ReminderSettings } from '@/components/life/device-settings';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useRawLife as useLife } from '@/data/store';
import { createState } from '@/data/seed';
import type { LifeState } from '@/data/types';
import { parseBackup } from '@/data/validation';
import { exportBackup, pickBackup } from '@/lib/backup';
import {
  Badge,
  Button,
  Card,
  Chip,
  ConfirmButton,
  Field,
  PageTitle,
  SectionTitle,
  Sheet,
  T,
  useTheme,
} from '@/components/life/ui';
import { useGo } from '@/components/life/shell';
import { Icon } from '@/components/life/icon';
import { ProfileBasicsCard } from '@/components/life/profile-basics';
export default function Settings() {
  const { state } = useLife();
  return <SettingsForm key={JSON.stringify(state.profile)} />;
}
function SettingsForm() {
  const { C, S, isDark } = useTheme();
  const go = useGo();
  const { state, update, notify } = useLife();
  const [name, setName] = useState(state.profile.name);
  const [budget, setBudget] = useState(String(state.profile.monthlyBudget));
  const [focus, setFocus] = useState(String(state.profile.focusGoal));
  const [currency, setCurrency] = useState(state.profile.currency);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [restore, setRestore] = useState<LifeState | null>(null);
  const [paste, setPaste] = useState(false);
  const [raw, setRaw] = useState('');
  const save = () => {
    if (
      !Number.isFinite(Number(budget)) ||
      Number(budget) < 0 ||
      !Number.isFinite(Number(focus)) ||
      Number(focus) <= 0 ||
      Number(focus) > 24
    )
      return setError('Use a budget of zero or more and a focus goal between 0 and 24 hours.');
    update((s) => ({
      ...s,
      profile: {
        ...s.profile,
        name: name.trim(),
        currency,
        monthlyBudget: Number(budget),
        focusGoal: Number(focus),
      },
    }));
    setError('');
    notify('Preferences saved');
  };
  const backup = async () => {
    setBusy(true);
    try {
      await exportBackup(JSON.stringify(state, null, 2));
      notify('Backup ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };
  const inspect = (raw: string) => {
    try {
      setRestore(parseBackup(raw));
      setPaste(false);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid backup');
    }
  };
  const pick = async () => {
    try {
      const raw = await pickBackup();
      if (raw) inspect(raw);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open backup');
    }
  };
  return (
    <View style={S.stack}>
      <PageTitle title="Settings" subtitle="Make Doc.it yours." />
      <Card style={{ gap: 16 }}>
        <SectionTitle title="Appearance" action={<Badge>{isDark ? 'Dark' : 'Light'}</Badge>} />
        <View style={[S.row, { gap: 12 }]}>
          <Icon name={isDark ? 'moon' : 'sun'} color={C.red} />
          <View style={{ flex: 1 }}>
            <T weight="600">Follows your device</T>
            <T color={C.muted} size={13}>
              Light and dark mode switch automatically.
            </T>
          </View>
        </View>
        <Button variant="secondary" icon="sliders" onPress={() => go('/customize-tabs')}>
          Customize tab bar
        </Button>
      </Card>
      <Card style={{ gap: 16 }}>
        <SectionTitle title="Preferences" />
        <Field
          label="Your name (optional)"
          placeholder="What should we call you?"
          value={name}
          onChangeText={setName}
        />
        <T size={13} weight="600">
          Currency
        </T>
        <View style={S.wrap}>
          {(['INR', 'USD', 'EUR', 'GBP'] as const).map((c) => (
            <Chip key={c} label={c} selected={currency === c} onPress={() => setCurrency(c)} />
          ))}
        </View>
        <Field
          label="Monthly budget · 0 means no budget"
          keyboardType="decimal-pad"
          value={budget}
          onChangeText={setBudget}
        />
        <Field
          label="Daily focus goal (hours)"
          keyboardType="decimal-pad"
          value={focus}
          onChangeText={setFocus}
        />
        <Button onPress={save}>Save preferences</Button>
      </Card>
      <ReminderSettings />
      <PrivacySettings />
      <Card style={{ gap: 12 }}>
        <SectionTitle title="Make it yours" />
        <Button variant="secondary" icon="grid" onPress={() => go('/widgets')}>
          Home-screen widgets
        </Button>
        <Button variant="secondary" icon="sparkles" onPress={() => go('/recap')}>
          Create a share card
        </Button>
      </Card>
      <ProfileBasicsCard />
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Your data" action={<Badge>On device</Badge>} />
        <T color={C.muted} size={13}>
          {state.entries.length} entries · {state.workouts.length} workouts · {state.habits.length}{' '}
          habits
        </T>
        <Button variant="secondary" icon="download" disabled={busy} onPress={backup}>
          {busy ? 'Preparing…' : 'Export backup'}
        </Button>
        <Button variant="secondary" icon="upload" onPress={pick}>
          Import backup
        </Button>
        <Button small variant="ghost" onPress={() => setPaste(true)}>
          Paste a backup instead
        </Button>
        <T color={C.muted} size={12}>
          Stored on this device. No account or cloud sync. Backups include your personal notes.
        </T>
      </Card>
      {!!error && <T color={C.red}>{error}</T>}
      <Card style={{ gap: 12 }}>
        <SectionTitle title="Start fresh" />
        <T color={C.muted} size={13}>
          Remove all logs, workouts, custom exercises, splits, habits, goals, dot-calendar days,
          countdowns, trackers, and chats. Your profile preferences stay.
        </T>
        <ConfirmButton
          onConfirm={() => {
            update((s) => ({ ...createState(), profile: s.profile }));
            notify('Workspace cleared');
          }}
        >
          Clear all records
        </ConfirmButton>
      </Card>
      <Sheet visible={paste} onClose={() => setPaste(false)} title="Paste backup">
        <Field
          multiline
          label="Doc.it JSON"
          value={raw}
          onChangeText={setRaw}
          style={{ minHeight: 180 }}
        />
        <Button onPress={() => inspect(raw)}>Review backup</Button>
        {!!error && <T color={C.red}>{error}</T>}
      </Sheet>
      <Sheet
        visible={!!restore}
        onClose={() => setRestore(null)}
        title="Restore backup?"
        subtitle="This replaces all records on this device."
      >
        <T>
          {restore?.entries.length || 0} entries · {restore?.habits.length || 0} habits ·{' '}
          {restore?.workouts.length || 0} workouts
        </T>
        <Button
          onPress={() => {
            if (restore) {
              update(() => restore);
              setRestore(null);
              notify('Backup restored');
            }
          }}
        >
          Replace with this backup
        </Button>
      </Sheet>
    </View>
  );
}
