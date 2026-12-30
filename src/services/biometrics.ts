import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as ScreenCapture from 'expo-screen-capture';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { validLocks } from '@/data/privacy';
const KEY = 'docit.section-locks.v1';
export async function readLocks(): Promise<string[]> {
  const raw = await SecureStore.getItemAsync(KEY);
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  if (!validLocks(value))
    throw new Error('Section lock settings could not be read. Try reopening the app.');
  return value;
}
export async function writeLocks(locks: string[]) {
  if (!validLocks(locks)) throw new Error('Invalid section lock settings.');
  await SecureStore.setItemAsync(KEY, JSON.stringify(locks), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}
export async function biometricAvailability() {
  if (Platform.OS === 'ios' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient)
    return { available: false, label: 'Use a development build to enable Face ID.' };
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  const supported = await LocalAuthentication.supportedAuthenticationTypesAsync();
  const available = await LocalAuthentication.hasHardwareAsync();
  return {
    available: available && enrolled,
    label: supported.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
      ? 'Face ID / face unlock'
      : 'Fingerprint / device passcode',
  };
}
export async function authenticate(reason: string) {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: 'Cancel',
    fallbackLabel: 'Use device passcode',
    disableDeviceFallback: false,
    biometricsSecurityLevel: 'strong',
  });
  if (!result.success)
    throw new Error(
      result.error === 'user_cancel' || result.error === 'system_cancel'
        ? 'Unlock cancelled.'
        : 'Could not verify your identity. Try again or use your device passcode.',
    );
}
export async function shieldAppSwitcher(enabled: boolean) {
  if (Platform.OS === 'ios') {
    if (enabled) await ScreenCapture.enableAppSwitcherProtectionAsync(1);
    else await ScreenCapture.disableAppSwitcherProtectionAsync();
  } else {
    if (enabled) await ScreenCapture.preventScreenCaptureAsync('docit-privacy');
    else await ScreenCapture.allowScreenCaptureAsync('docit-privacy');
  }
}
