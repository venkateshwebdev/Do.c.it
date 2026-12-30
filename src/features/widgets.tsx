import React from 'react';
import { Platform, Switch, View } from 'react-native';
import { useLife } from '@/data/store';
import { privateState } from '@/data/privacy';
import { widgetCards } from '@/data/widgets';
import { widgetsAvailable } from '@/services/widgets';
import { usePrivacy } from '@/components/life/privacy';
import { useDeviceServices } from '@/components/life/device-services';
import { Card, PageTitle, T, useTheme } from '@/components/life/ui';
export default function Widgets() {
  const { state, today } = useLife();
  const { locks } = usePrivacy();
  const { preferences, change, ready, error } = useDeviceServices();
  const { C, S } = useTheme();
  const cards = widgetCards(privateState(state, locks), true, locks, today);
  const available = widgetsAvailable();
  return (
    <View style={S.stack}>
      <PageTitle title="Home-screen widgets" subtitle="A small window into your day." />
      <Card style={{ gap: 12 }}>
        <View style={S.between}>
          <T weight="600" style={{ flex: 1 }}>
            Show progress on my home screen
          </T>
          <Switch
            accessibilityLabel="Enable home-screen widgets"
            value={preferences.widgets}
            disabled={!ready || !available}
            onValueChange={(value) => void change({ widgets: value })}
            trackColor={{ true: C.red }}
          />
        </View>
        <T color={C.muted} size={13}>
          Widgets never show money or private notes. Locked sections stay hidden, even after you
          unlock them in the app.
        </T>
        {!available && (
          <T size={13} color={C.red}>
            {Platform.OS === 'web'
              ? 'Add widgets from the iOS or Android app.'
              : 'Widgets require a development build; Expo Go cannot display home-screen widgets.'}
          </T>
        )}
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {cards.map((card) => (
          <View
            key={card.eyebrow}
            style={{
              backgroundColor: '#151518',
              borderRadius: 24,
              padding: 22,
              gap: 14,
              flexGrow: 1,
              flexBasis: 240,
              minHeight: 194,
            }}
          >
            <T color="#FF6772" size={10} weight="700" style={{ letterSpacing: 1.4 }}>
              DOC.IT / {card.eyebrow}
            </T>
            <T color="#FFFFFF" size={34} weight="700">
              {card.value}
            </T>
            <T color="#E3DFDB" size={13}>
              {card.detail}
            </T>
            <T color="#A9A4A4" size={10}>
              {card.footer}
            </T>
          </View>
        ))}
      </View>
      <Card style={{ gap: 12 }}>
        <T weight="600">Add a widget</T>
        <T size={13} color={C.muted}>
          {Platform.OS === 'android'
            ? 'Touch and hold an empty area of your home screen, choose Widgets, then find Doc.it. Drag Today, Focus, or Next milestone onto your home screen.'
            : 'On iPhone, touch and hold your home screen, choose Edit → Add Widget, and search for Doc.it. On Android, touch and hold the home screen and choose Widgets → Doc.it.'}
        </T>
        <T size={12} color={C.muted}>
          Progress refreshes when you use Doc.it. The update date stays visible; Android may keep
          the last snapshot until you reopen the app. Turning this off replaces saved snapshots with
          a neutral Doc.it card.
        </T>
      </Card>
      {!!error && <T color={C.red}>{error}</T>}
    </View>
  );
}
