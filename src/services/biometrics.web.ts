export async function readLocks(): Promise<string[]> {
  return [];
}
export async function writeLocks(_locks: string[]) {
  throw new Error('Biometric section locks are available in the iOS and Android app.');
}
export async function biometricAvailability() {
  return {
    available: false,
    label: 'Face ID and fingerprint locks are available in the mobile app.',
  };
}
export async function authenticate(_reason: string) {
  throw new Error('Use the mobile app for biometric authentication.');
}
export async function shieldAppSwitcher(_enabled: boolean) {}
