import { DeviceServicesProvider } from '@/components/life/device-services';
import { PrivacyProvider } from '@/components/life/privacy';
import { CountdownProvider } from '@/components/life/countdowns';
import { CommandProvider } from '@/components/life/commands';
import { Slot } from 'expo-router';
import { AppTheme } from '@/components/life/theme';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LifeProvider } from '@/data/store';
import { AppShell } from '@/components/life/shell';
import '@/global.css';
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppTheme>
        <LifeProvider>
          <PrivacyProvider>
            <DeviceServicesProvider>
              <CommandProvider>
                <CountdownProvider>
                  <AppShell>
                    <Slot />
                  </AppShell>
                </CountdownProvider>
              </CommandProvider>
            </DeviceServicesProvider>
          </PrivacyProvider>
        </LifeProvider>
      </AppTheme>
    </SafeAreaProvider>
  );
}
