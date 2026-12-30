import React, { useEffect, useState } from 'react';
import { Linking, Platform, Switch, View } from 'react-native';
import { useLife } from '@/data/store';
import { LOCKABLE_SECTIONS } from '@/data/privacy';
import { biometricAvailability } from '@/services/biometrics';
import { usePrivacy } from './privacy';
import { useDeviceServices } from './device-services';
import { Button, Card, SectionTitle, T, useTheme } from './ui';
import { useGo } from './shell';
export function ReminderSettings() {
  const { C, S } = useTheme();
  const { preferences, ready, granted, busy, error, change, enableNotifications } =
    useDeviceServices();
  const go = useGo();
  return (
    <Card style={{ gap: 16 }}>
      <SectionTitle title="Gentle reminders" />
      <T size={13} color={C.muted}>
        One grouped deadline reminder at 6 pm the day before. Timer alerts only for sessions you
        start. No promotional alerts or daily streak nudges.
      </T>
      <View style={S.between}>
        <T style={{ flex: 1 }}>Local notifications</T>
        <Switch
          accessibilityLabel="Enable local notifications"
          value={preferences.notifications && granted}
          disabled={!ready || busy || Platform.OS === 'web'}
          onValueChange={(value) =>
            value ? void enableNotifications() : void change({ notifications: false })
          }
          trackColor={{ true: C.red }}
        />
      </View>
      {(
        [
          { key: 'deadlines', title: 'Upcoming goals & milestones' },
          { key: 'timers', title: 'Focus & play timer finished' },
          { key: 'rest', title: 'Workout rest timer finished' },
        ] as const
      ).map((item) => (
        <View style={S.between} key={item.key}>
          <T size={13} style={{ flex: 1 }}>
            {item.title}
          </T>
          <Switch
            accessibilityLabel={item.title}
            value={preferences[item.key]}
            disabled={!ready}
            onValueChange={(value) => void change({ [item.key]: value })}
            trackColor={{ true: C.red }}
          />
        </View>
      ))}
      <T size={12} color={C.muted}>
        {Platform.OS === 'web'
          ? 'Scheduled device notifications are available in the mobile app. Upcoming reminders are available here.'
          : 'Alerts contain generic text, with no private titles or amounts. Device settings can affect delivery time.'}
      </T>
      {!!error && (
        <T size={12} color={C.red}>
          {error}
        </T>
      )}
      {!granted && Platform.OS !== 'web' && (
        <Button
          variant="secondary"
          disabled={busy || !ready}
          onPress={() => void enableNotifications()}
        >
          Allow reminders
        </Button>
      )}
      {Platform.OS !== 'web' && (
        <Button variant="ghost" onPress={() => void Linking.openSettings()}>
          Open device settings
        </Button>
      )}
      <Button variant="secondary" icon="bell" onPress={() => go('/notifications')}>
        Upcoming reminders
      </Button>
    </Card>
  );
}
export function PrivacySettings() {
  const { C, S } = useTheme();
  const { state } = useLife();
  const { locks, busy, error, toggle, lockNow } = usePrivacy();
  const [availability, setAvailability] = useState({
    available: false,
    label: 'Checking biometrics…',
  });
  useEffect(() => {
    void biometricAvailability()
      .then(setAvailability)
      .catch(() =>
        setAvailability({ available: false, label: 'Biometrics are unavailable on this device.' }),
      );
  }, []);
  return (
    <Card style={{ gap: 16 }}>
      <SectionTitle title="Private sections" />
      <T size={13} color={C.muted}>
        Choose which pages require Face ID, fingerprint, or your device passcode. Sections relock
        when the app goes into the background.
      </T>
      <T size={12} color={C.muted}>
        {availability.label}
      </T>
      {[
        ...LOCKABLE_SECTIONS,
        ...state.trackers.map((tracker) => ({
          target: `tracker:${tracker.id}`,
          label: tracker.name,
        })),
      ].map((section) => (
        <View key={section.target} style={S.between}>
          <T size={14} style={{ flex: 1 }}>
            {section.label}
          </T>
          <Switch
            accessibilityLabel={`Lock ${section.label}`}
            value={locks.includes(section.target)}
            disabled={busy || (!availability.available && !locks.includes(section.target))}
            onValueChange={() => void toggle(section.target)}
            trackColor={{ true: C.red }}
          />
        </View>
      ))}
      <T size={12} color={C.muted}>
        Locks apply on this device. Protected data is hidden from other pages while locked, and
        always excluded from widgets and share cards. Settings also requires an unlock when any
        section is locked.
      </T>
      {!!locks.length && (
        <Button variant="secondary" icon="lock" disabled={busy} onPress={lockNow}>
          Lock private sections now
        </Button>
      )}
      {!!error && (
        <T size={12} color={C.red}>
          {error}
        </T>
      )}
    </Card>
  );
}
