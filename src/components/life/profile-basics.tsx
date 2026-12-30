import React, { useState } from 'react';
import { View } from 'react-native';
import { useLife } from '@/data/store';
import { birthdayFromParts, horizonError, saveLifeHorizon } from '@/data/days-left';
import { calendarDate } from '@/data/calendar';
import { Button, Card, ConfirmButton, Field, SectionTitle, Sheet, T, useTheme } from './ui';

export function ProfileBasicsSheet({ onClose }: { onClose: () => void }) {
  const { state, update, notify, today } = useLife();
  const { C, S } = useTheme();
  const horizon = state.profile.lifeHorizon;
  const parts = horizon?.birthDate.split('-') || ['', '', ''];
  const [name, setName] = useState(state.profile.name);
  const [day, setDay] = useState(parts[2]);
  const [month, setMonth] = useState(parts[1]);
  const [year, setYear] = useState(parts[0]);
  const [years, setYears] = useState(String(horizon?.lifespanYears ?? 88));
  const [error, setError] = useState('');
  const save = () => {
    const birthday = birthdayFromParts(day.trim(), month.trim(), year.trim());
    const age = /^\d{1,2}$/.test(years.trim()) ? Number(years) : NaN;
    const issue = horizonError(birthday, age, today);
    if (issue) return setError(issue);
    update((s) => saveLifeHorizon(s, birthday, age, name, today));
    notify('Your time horizon is saved');
    onClose();
  };
  return (
    <Sheet
      visible
      onClose={onClose}
      title="Your basics"
      subtitle="Your birthday. Your perspective on time."
    >
      <Field
        label="Your name (optional)"
        value={name}
        onChangeText={setName}
        maxLength={100}
        autoCorrect={false}
      />
      <View style={{ gap: 8 }}>
        <T weight="600">Birthday</T>
        <View style={[S.row, { gap: 10, alignItems: 'flex-start' }]}>
          <View style={{ flex: 1 }}>
            <Field
              label="Day"
              accessibilityLabel="Birthday day"
              placeholder="DD"
              value={day}
              onChangeText={setDay}
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Month"
              accessibilityLabel="Birthday month"
              placeholder="MM"
              value={month}
              onChangeText={setMonth}
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>
          <View style={{ flex: 1.5 }}>
            <Field
              label="Year"
              accessibilityLabel="Birthday year"
              placeholder="YYYY"
              value={year}
              onChangeText={setYear}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>
        </View>
        <T size={12} color={C.muted}>
          Use a real birthday within the last 90 years.
        </T>
      </View>
      <Field
        label="Estimated lifespan (years)"
        value={years}
        onChangeText={setYears}
        keyboardType="number-pad"
        maxLength={2}
      />
      <T size={12} color={C.muted}>
        Choose 1–88 years from your birthday. This is a personal estimate, never a prediction of how
        long you will live.
      </T>
      {!!error && (
        <T color={C.red} size={13}>
          {error}
        </T>
      )}
      <Button icon="check" onPress={save}>
        {horizon ? 'Save my horizon' : 'Start my countdown'}
      </Button>
      {horizon && (
        <ConfirmButton
          onConfirm={() => {
            update((s) => {
              const { lifeHorizon: removed, ...profile } = s.profile;
              void removed;
              return { ...s, profile };
            });
            notify('Birthday and time horizon removed');
            onClose();
          }}
        >
          Remove birthday & horizon
        </ConfirmButton>
      )}
    </Sheet>
  );
}

export function ProfileBasicsCard() {
  const { state } = useLife();
  const { C } = useTheme();
  const [open, setOpen] = useState(false);
  const horizon = state.profile.lifeHorizon;
  return (
    <>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Your basics" />
        <T color={C.muted} size={13}>
          {horizon
            ? `${calendarDate(horizon.birthDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} · chosen horizon ${horizon.lifespanYears} years`
            : "Add your birthday and a lifespan estimate to set up What's left."}
        </T>
        <Button variant="secondary" icon="clock" onPress={() => setOpen(true)}>
          {horizon ? 'Edit birthday & horizon' : "Set up What's left"}
        </Button>
      </Card>
      {open && <ProfileBasicsSheet onClose={() => setOpen(false)} />}
    </>
  );
}
