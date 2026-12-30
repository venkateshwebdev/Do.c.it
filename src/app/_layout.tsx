import { DeviceServicesProvider } from '@/components/life/device-services';
import { PrivacyProvider } from '@/components/life/privacy';
import { CountdownProvider } from '@/components/life/countdowns';
import { CommandProvider } from '@/components/life/commands';
import { Stack } from 'expo-router';
import { AppTheme } from '@/components/life/theme';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LifeProvider, useLife } from '@/data/store';
import { ActivityIndicator, View } from 'react-native';
import { T, useTheme } from '@/components/life/ui';
import '@/global.css';
export const unstable_settings = { anchor: '(tabs)' };
function Navigation() {
  const { C, isDark } = useTheme();
  const { ready, error } = useLife();
  if (!ready)
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          backgroundColor: C.bg,
        }}
      >
        {error ? <T>{error}</T> : <ActivityIndicator color={C.red} />}
      </View>
    );
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: C.bg },
        statusBarStyle: isDark ? 'light' : 'dark',
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="index" options={{ animation: 'none' }} />
      <Stack.Screen name="customize-tabs" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppTheme>
        <LifeProvider>
          <PrivacyProvider>
            <DeviceServicesProvider>
              <CommandProvider>
                <CountdownProvider>
                  <Navigation />
                </CountdownProvider>
              </CommandProvider>
            </DeviceServicesProvider>
          </PrivacyProvider>
        </LifeProvider>
      </AppTheme>
    </SafeAreaProvider>
  );
}
