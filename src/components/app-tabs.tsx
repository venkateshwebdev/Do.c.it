import { describePin, visibleTabs } from '@/data/navigation';
import { useLife } from '@/data/store';
import { NativeTabs } from 'expo-router/native-tabs';
import { type ComponentProps } from 'react';
import { useTheme } from './life/ui';
import { ICON_METRICS } from './life/icon';
import { tabIconAssets } from './life/tab-icon-assets';
import { useQuickLog } from './life/commands';
// Five permanent native positions keep Log centered while favorites change.
// Log emits tabPress but does not replace the selected screen.
export default function AppTabs() {
  const { C } = useTheme();
  const { state } = useLife();
  const openLog = useQuickLog();
  // SDK 58 exposes Android glyph sizing through the native screen appearance.
  // This replaces the complete appearance, so preserve every theme/label color.
  const nativeAppearance: ComponentProps<typeof NativeTabs.Trigger>['unstable_nativeProps'] = {
    android: {
      standardAppearance: {
        tabBarItemIconSize: ICON_METRICS.tabSize,
        tabBarItemActiveIndicatorWidth: 48,
        tabBarItemActiveIndicatorHeight: 36,
        tabBarBackgroundColor: C.surface,
        tabBarItemActiveIndicatorColor: C.redSoft,
        tabBarItemActiveIndicatorEnabled: true,
        tabBarItemRippleColor: C.redSoft,
        tabBarItemLabelVisibilityMode: 'labeled',
        tabBarItemTitleSmallLabelFontSize: 11,
        tabBarItemTitleLargeLabelFontSize: 11,
        normal: { tabBarItemTitleFontColor: C.muted, tabBarItemIconColor: C.muted },
        selected: { tabBarItemTitleFontColor: C.red, tabBarItemIconColor: C.red },
      },
    },
  };
  const slots = visibleTabs(state.navigation.tabs, state.trackers).map((pin) => {
    const option = pin && describePin(pin, state.trackers);
    const icon = tabIconAssets[option?.icon || 'layers'] || tabIconAssets.layers;
    return { option, icon };
  });
  return (
    <>
      <NativeTabs
        tintColor={C.red}
        backgroundColor={C.surface}
        iconColor={{ default: C.muted, selected: C.red }}
        labelStyle={{
          default: { color: C.muted, fontSize: 11 },
          selected: { color: C.red, fontSize: 11 },
        }}
        labelVisibilityMode="labeled"
        indicatorColor={C.redSoft}
        disableTransparentOnScrollEdge
        backBehavior="initialRoute"
      >
        <NativeTabs.Trigger
          name="tab-1"
          unstable_nativeProps={nativeAppearance}
          disableAutomaticContentInsets
        >
          <NativeTabs.Trigger.Icon renderingMode="template" src={slots[0].icon} />
          <NativeTabs.Trigger.Label hidden>
            {slots[0].option?.label || 'Space'}
          </NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="tab-2"
          unstable_nativeProps={nativeAppearance}
          disableAutomaticContentInsets
        >
          <NativeTabs.Trigger.Icon renderingMode="template" src={slots[1].icon} />
          <NativeTabs.Trigger.Label hidden>
            {slots[1].option?.label || 'Space'}
          </NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="log-action"
          disabled
          listeners={{ tabPress: () => openLog() }}
          unstable_nativeProps={nativeAppearance}
        >
          <NativeTabs.Trigger.Icon renderingMode="original" src={tabIconAssets.log} />
          <NativeTabs.Trigger.Label hidden>Log</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="tab-3"
          unstable_nativeProps={nativeAppearance}
          disableAutomaticContentInsets
        >
          <NativeTabs.Trigger.Icon renderingMode="template" src={slots[2].icon} />
          <NativeTabs.Trigger.Label hidden>
            {slots[2].option?.label || 'Space'}
          </NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="more"
          unstable_nativeProps={nativeAppearance}
          disableAutomaticContentInsets
        >
          <NativeTabs.Trigger.Icon renderingMode="template" src={tabIconAssets.more} />
          <NativeTabs.Trigger.Label hidden>More</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
